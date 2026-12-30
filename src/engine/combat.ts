import { CLASSES } from '../content/classes';
import { ENEMIES } from '../content/enemies';
import { RULES } from '../content/rules';

import { getPassives, healCharacter } from './character';
import type {
  ActionId,
  DamageSource,
  EnemyId,
  EnemyMove,
  FightState,
  GameEvent,
  RunState,
  StatusEffect,
} from './types';

export type FightResult = 'ongoing' | 'won' | 'lost';

export interface Intent {
  kind: 'attack' | 'guard' | 'buff' | 'debuff' | 'charging' | 'healing';
  move: EnemyMove;
  /** Only for attacks: the exact damage before blocking. */
  damage?: number;
}

export interface ActionInfo {
  action: ActionId;
  available: boolean;
  /** Why the action can't be used. */
  reason?: string;
  staminaCost: number;
  /** Damage the enemy would take, for Attack and Special. */
  damage?: number;
  /** How much of the shown attack would be blocked, for Defend, and for Rest with Deep Breath. */
  blocked?: number;
  /** Stamina that would be restored, for Rest. */
  staminaGain?: number;
}

export function createFight(run: RunState, enemyId: EnemyId, elite: boolean): FightState {
  const baseHp = ENEMIES[enemyId].hp;
  const hp = elite ? Math.round((baseHp * (100 + RULES.eliteHpPercent)) / 100) : baseHp;
  return {
    enemyId,
    elite,
    turn: 0,
    enemy: { hp, maxHp: hp, moveIndex: 0, strength: 0, guard: 0, poison: null, burn: null },
    player: {
      stamina: run.character.maxStamina,
      stored: 0,
      charges: 0,
      weaken: 0,
      poison: null,
      burn: null,
      attacksMade: 0,
      restedLastTurn: false,
      staminaRefillUsed: false,
    },
  };
}

// --- What the screen can ask ---

function currentMove(fight: FightState): EnemyMove {
  return ENEMIES[fight.enemyId].pattern[fight.enemy.moveIndex];
}

const INTENT_KINDS: Record<EnemyMove['type'], Intent['kind']> = {
  attack: 'attack',
  guard: 'guard',
  strength: 'buff',
  weaken: 'debuff',
  drainStamina: 'debuff',
  charge: 'charging',
  heal: 'healing',
};

export function getIntent(fight: FightState): Intent {
  const move = currentMove(fight);
  const intent: Intent = { kind: INTENT_KINDS[move.type], move };
  if (move.type === 'attack') intent.damage = enemyAttackDamage(fight, move.damage, 0);
  return intent;
}

export function getActions(run: RunState, fight: FightState): Record<ActionId, ActionInfo> {
  const { character } = run;
  const { player } = fight;
  const passives = getPassives(run);
  const move = currentMove(fight);
  const blockedWith = (percent: number) =>
    move.type === 'attack' ? blockAttack(fight, move.damage, percent).blocked : undefined;

  const attackCost = player.attacksMade < passives.freeAttacks ? 0 : RULES.attackCost;
  const needsStamina = (cost: number) =>
    player.stamina >= cost ? { available: true } : { available: false, reason: 'Not enough stamina' };

  return {
    attack: {
      action: 'attack',
      staminaCost: attackCost,
      damage: attackDamage(run, fight),
      ...needsStamina(attackCost),
    },
    defend: {
      action: 'defend',
      staminaCost: RULES.defendCost,
      blocked: blockedWith(character.block),
      ...needsStamina(RULES.defendCost),
    },
    rest: {
      action: 'rest',
      staminaCost: 0,
      staminaGain: Math.min(RULES.restStamina + passives.restBonus, character.maxStamina - player.stamina),
      blocked: passives.restBlock > 0 ? blockedWith(passives.restBlock) : undefined,
      available: true,
    },
    special: getSpecialInfo(run, fight),
  };
}

function getSpecialInfo(run: RunState, fight: FightState): ActionInfo {
  const { character } = run;
  const { player } = fight;
  switch (CLASSES[run.character.classId].special) {
    case 'retaliate': {
      const reason = player.stored < 1 ? 'No stored damage' : undefined;
      return specialInfo(0, specialDamage(run, fight, player.stored), reason);
    }
    case 'arcaneBlast': {
      const reason = player.charges < RULES.minCharges ? `Needs ${RULES.minCharges} charges` : undefined;
      return specialInfo(0, specialDamage(run, fight, character.attack * player.charges), reason);
    }
    case 'backstab': {
      const cost = RULES.backstabCost;
      const isAttacked = currentMove(fight).type === 'attack';
      const reason = isAttacked ? 'Enemy is attacking' : player.stamina < cost ? 'Not enough stamina' : undefined;
      const base = (character.attack * RULES.backstabPercent) / 100 + RULES.backstabBonus;
      return specialInfo(cost, specialDamage(run, fight, base, true), reason);
    }
  }
}

function specialInfo(staminaCost: number, damage: number, reason?: string): ActionInfo {
  return { action: 'special', staminaCost, damage, available: reason === undefined, reason };
}

// --- Damage calculation ---

/** Fixed bonuses are already in `base`. Percentages are whole numbers, so only the last step rounds. */
function playerDamage(
  run: RunState,
  fight: FightState,
  base: number,
  bonusPercent: number,
  ignoresGuard = false,
): number {
  const weaken = fight.player.weaken > 0 ? RULES.weakenPercent : 0;
  const { guardReversed } = getPassives(run);
  const guard = guardReversed > 0 ? -fight.enemy.guard : ignoresGuard ? 0 : fight.enemy.guard;
  return Math.round((base * (100 + bonusPercent) * (100 - weaken) * (100 - guard)) / 1_000_000);
}

function attackDamage(run: RunState, fight: FightState): number {
  const { player } = fight;
  const passives = getPassives(run);
  let base = run.character.attack;
  if (player.attacksMade === 0) base += passives.firstAttackBonus;
  if (player.restedLastTurn) base += passives.afterRestBonus;
  return playerDamage(run, fight, base, finisherPercent(run, fight));
}

function specialDamage(run: RunState, fight: FightState, base: number, ignoresGuard = false): number {
  const { afterRestBonus, specialPercent } = getPassives(run);
  const bonus = fight.player.restedLastTurn ? afterRestBonus : 0;
  return playerDamage(run, fight, base + bonus, specialPercent + finisherPercent(run, fight), ignoresGuard);
}

function finisherPercent(run: RunState, { enemy }: FightState): number {
  const enemyIsLow = enemy.hp * 100 < enemy.maxHp * RULES.finisherBelowPercent;
  return enemyIsLow ? getPassives(run).finisherPercent : 0;
}

function enemyAttackDamage(fight: FightState, moveDamage: number, block: number): number {
  const { enemy } = fight;
  const enraged = enemy.hp * 2 < enemy.maxHp ? (ENEMIES[fight.enemyId].enragedPercent ?? 0) : 0;
  const bonus = (fight.elite ? RULES.eliteDamagePercent : 0) + enraged;
  return Math.ceil(((moveDamage + enemy.strength) * (100 + bonus) * (100 - block)) / 10_000);
}

function blockAttack(fight: FightState, moveDamage: number, blockPercent: number): { blocked: number; taken: number } {
  const taken = enemyAttackDamage(fight, moveDamage, blockPercent);
  return { taken, blocked: enemyAttackDamage(fight, moveDamage, 0) - taken };
}

// --- Playing a turn ---

/** Plays one complete turn. Changes the run and the fight, and adds what happened to `events`. */
export function playTurn(run: RunState, fight: FightState, action: ActionId, events: GameEvent[]): FightResult {
  const info = getActions(run, fight)[action];
  if (!info.available) throw new Error(`${action} is unavailable: ${info.reason}`);

  fight.turn += 1;
  run.summary.turns += 1;

  playerActs(run, fight, info, events);
  if (fight.enemy.hp === 0) return 'won';

  const afterBurn = tickStatus(run, fight, 'burn', events);
  if (afterBurn !== 'ongoing') return afterBurn;

  const afterEnemy = enemyActs(run, fight, action, events);
  if (afterEnemy !== 'ongoing') return afterEnemy;

  const afterPoison = tickStatus(run, fight, 'poison', events);
  if (afterPoison !== 'ongoing') return afterPoison;

  fight.enemy.moveIndex = (fight.enemy.moveIndex + 1) % ENEMIES[fight.enemyId].pattern.length;
  return 'ongoing';
}

function playerActs(run: RunState, fight: FightState, info: ActionInfo, events: GameEvent[]): void {
  const { enemy, player } = fight;
  events.push({ type: 'playerActed', action: info.action });
  changeStamina(run, fight, -info.staminaCost, events);

  switch (info.action) {
    case 'attack':
      damageEnemy(run, fight, info.damage ?? 0, 'attack', events);
      player.attacksMade += 1;
      if (CLASSES[run.character.classId].special === 'arcaneBlast') gainCharge(fight, events);
      break;
    case 'special':
      // Each of these belongs to one class, and is always 0 for the others.
      player.stored = 0;
      player.charges = 0;
      damageEnemy(run, fight, info.damage ?? 0, 'special', events);
      break;
    case 'rest':
      changeStamina(run, fight, info.staminaGain ?? 0, events);
      break;
    case 'defend':
      break;
  }

  // Guard and Weaken last for the player's action, whatever it was.
  if (enemy.guard > 0) {
    enemy.guard = 0;
    events.push({ type: 'guardEnded' });
  }
  if (player.weaken > 0) player.weaken -= 1;
  player.restedLastTurn = info.action === 'rest';
}

function gainCharge(fight: FightState, events: GameEvent[]): void {
  if (fight.player.charges >= RULES.maxCharges) return;
  fight.player.charges += 1;
  events.push({ type: 'chargesGained', amount: 1 });
}

function enemyActs(run: RunState, fight: FightState, action: ActionId, events: GameEvent[]): FightResult {
  const { enemy, player } = fight;
  const move = currentMove(fight);
  events.push({ type: 'enemyActed', move });

  switch (move.type) {
    case 'attack':
      return enemyAttacks(run, fight, move, action, events);
    case 'guard':
      enemy.guard = move.percent;
      events.push({ type: 'guardStarted', percent: move.percent });
      break;
    case 'weaken': {
      const turns = turnsOnPlayer(run, move.turns);
      player.weaken = turns;
      if (turns > 0) events.push({ type: 'statusApplied', target: 'player', status: 'weaken', turns });
      break;
    }
    case 'drainStamina':
      changeStamina(run, fight, -move.amount, events);
      break;
    case 'strength':
      enemy.strength += move.amount;
      events.push({ type: 'strengthGained', amount: move.amount });
      break;
    case 'heal':
      healEnemy(fight, move.amount, events);
      break;
    case 'charge':
      break;
  }
  return 'ongoing';
}

function enemyAttacks(
  run: RunState,
  fight: FightState,
  move: EnemyMove & { type: 'attack' },
  action: ActionId,
  events: GameEvent[],
): FightResult {
  const { player } = fight;
  const { restBlock, thorns } = getPassives(run);
  const blockPercent = action === 'defend' ? run.character.block : action === 'rest' ? restBlock : 0;
  const { taken, blocked } = blockAttack(fight, move.damage, blockPercent);

  const lost = damagePlayer(run, fight, taken, blocked, 'enemyAttack', events);
  if (run.character.hp === 0) return 'lost';

  if (action === 'defend' && blocked > 0 && CLASSES[run.character.classId].special === 'retaliate') {
    const stored = Math.min(blocked, RULES.retaliateLimit - player.stored);
    player.stored += stored;
    if (stored > 0) events.push({ type: 'damageStored', amount: stored });
  }

  if (move.drainPercent) healEnemy(fight, Math.floor((lost * move.drainPercent) / 100), events);

  for (const status of ['poison', 'burn'] as const) {
    const effect = move[status];
    const turns = effect ? turnsOnPlayer(run, effect.turns) : 0;
    if (effect && turns > 0) {
      player[status] = { damage: effect.damage, turns };
      events.push({ type: 'statusApplied', target: 'player', status, damage: effect.damage, turns });
    }
  }

  if (thorns > 0) {
    damageEnemy(run, fight, thorns, 'thorns', events);
    if (fight.enemy.hp === 0) return 'won';
  }
  return 'ongoing';
}

/** Poison or Burn on both sides. The enemy goes first, so the player wins if both would die. */
function tickStatus(run: RunState, fight: FightState, status: 'poison' | 'burn', events: GameEvent[]): FightResult {
  const onEnemy = fight.enemy[status];
  if (onEnemy) {
    damageEnemy(run, fight, onEnemy.damage, status, events);
    fight.enemy[status] = oneTurnLess(onEnemy);
    if (fight.enemy.hp === 0) return 'won';
  }
  const onPlayer = fight.player[status];
  if (onPlayer) {
    damagePlayer(run, fight, onPlayer.damage, 0, status, events);
    fight.player[status] = oneTurnLess(onPlayer);
    if (run.character.hp === 0) return 'lost';
  }
  return 'ongoing';
}

function oneTurnLess(effect: StatusEffect): StatusEffect | null {
  return effect.turns > 1 ? { ...effect, turns: effect.turns - 1 } : null;
}

function turnsOnPlayer(run: RunState, turns: number): number {
  return Math.max(turns - getPassives(run).statusTurnsReduced, 0);
}

function changeStamina(run: RunState, fight: FightState, amount: number, events: GameEvent[]): void {
  const before = fight.player.stamina;
  fight.player.stamina = Math.min(Math.max(before + amount, 0), run.character.maxStamina);
  const changed = fight.player.stamina - before;
  if (changed !== 0) events.push({ type: 'staminaChanged', amount: changed });
}

function damageEnemy(
  run: RunState,
  fight: FightState,
  amount: number,
  source: DamageSource,
  events: GameEvent[],
): void {
  const lost = Math.min(amount, fight.enemy.hp);
  fight.enemy.hp -= lost;
  run.summary.damageDealt += lost;
  events.push({ type: 'damage', target: 'enemy', amount, blocked: 0, source });
}

function healEnemy(fight: FightState, amount: number, events: GameEvent[]): void {
  const healed = Math.min(amount, fight.enemy.maxHp - fight.enemy.hp);
  fight.enemy.hp += healed;
  if (healed > 0) events.push({ type: 'healed', target: 'enemy', amount: healed });
}

/** Returns the HP actually lost. */
function damagePlayer(
  run: RunState,
  fight: FightState,
  amount: number,
  blocked: number,
  source: DamageSource,
  events: GameEvent[],
): number {
  const { character } = run;
  const before = character.hp;
  const lost = Math.min(amount, before);
  character.hp -= lost;
  events.push({ type: 'damage', target: 'player', amount, blocked, source });

  const limit = getPassives(run).staminaRefillBelowPercent * character.maxHp;
  if (character.hp * 100 < limit && character.hp > 0 && !fight.player.staminaRefillUsed) {
    fight.player.staminaRefillUsed = true;
    changeStamina(run, fight, character.maxStamina, events);
  }
  return lost;
}

/** Effects that happen after a won fight, before XP. */
export function healAfterFight(run: RunState, events: GameEvent[]): void {
  const healed = healCharacter(run.character, getPassives(run).healAfterFight);
  if (healed > 0) events.push({ type: 'healed', target: 'player', amount: healed });
}
