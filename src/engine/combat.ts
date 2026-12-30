import { CLASSES } from '../content/classes';
import { ENEMIES } from '../content/enemies';
import { RULES } from '../content/rules';

import { getDefendPercent, getPassives, healCharacter, revive } from './character';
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
  kind: 'attack' | 'guard' | 'buff' | 'debuff' | 'charging' | 'healing' | 'frozen';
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
  /** HP paid for it. It never costs the last HP. */
  hpCost: number;
  /** Damage the enemy would take, for Attack and Special. */
  damage?: number;
  /** How much of the shown attack would be blocked, for Defend, for Rest with Deep Breath, and for Retaliate with Bulwark. */
  blocked?: number;
  /** Stamina that would be restored, for Rest, and for Backstab with Shadow Step. */
  staminaGain?: number;
}

/** A move that takes the place of a cancelled one. */
const FROZEN: EnemyMove = { name: 'Frozen', type: 'frozen' };

export function createFight(run: RunState, enemyId: EnemyId, elite: boolean): FightState {
  const { headStart, firstActionCancelled } = getPassives(run);
  const { special } = CLASSES[run.character.classId];
  const baseHp = ENEMIES[enemyId].hp;
  const hp = elite ? Math.round((baseHp * (100 + RULES.eliteHpPercent)) / 100) : baseHp;
  return {
    enemyId,
    elite,
    turn: 0,
    enemy: {
      hp,
      maxHp: hp,
      moveIndex: 0,
      strength: 0,
      guard: 0,
      frozen: firstActionCancelled > 0,
      exposed: false,
      provoked: false,
      poison: null,
      burn: null,
    },
    player: {
      stamina: run.character.maxStamina,
      stored: headStart > 0 && special === 'retaliate' ? RULES.headStartStored : 0,
      charges: headStart > 0 && special === 'arcaneBlast' ? RULES.headStartCharges : 0,
      weaken: 0,
      poison: null,
      burn: null,
      attacksMade: 0,
      specialsMade: 0,
      restedLastTurn: false,
      staminaRefillUsed: false,
      secondWindUsed: false,
    },
  };
}

// --- What the screen can ask ---

function currentMove(fight: FightState): EnemyMove {
  return fight.enemy.frozen ? FROZEN : ENEMIES[fight.enemyId].pattern[fight.enemy.moveIndex];
}

const INTENT_KINDS: Record<EnemyMove['type'], Intent['kind']> = {
  attack: 'attack',
  guard: 'guard',
  strength: 'buff',
  weaken: 'debuff',
  drainStamina: 'debuff',
  charge: 'charging',
  heal: 'healing',
  frozen: 'frozen',
};

export function getIntent(run: RunState, fight: FightState): Intent {
  const move = currentMove(fight);
  const intent: Intent = { kind: INTENT_KINDS[move.type], move };
  if (move.type === 'attack') intent.damage = enemyAttackDamage(run, fight, move.damage, 0);
  return intent;
}

/** How much damage can be stored for Retaliate. */
export function getStoredLimit(run: RunState): number {
  return RULES.retaliateLimit + getPassives(run).storedLimitBonus;
}

export function getActions(run: RunState, fight: FightState): Record<ActionId, ActionInfo> {
  const { character } = run;
  const { player } = fight;
  const passives = getPassives(run);

  const attackCost = player.attacksMade < passives.freeAttacks ? 0 : RULES.attackCost + passives.attackCostBonus;
  const missingStamina = character.maxStamina - player.stamina;

  return {
    attack: {
      action: 'attack',
      damage: attackDamage(run, fight),
      ...payStamina(run, fight, attackCost),
    },
    defend: {
      action: 'defend',
      blocked: blockedWith(run, fight, getDefendPercent(run)),
      ...payStamina(run, fight, RULES.defendCost + passives.defendCostBonus),
    },
    rest: {
      action: 'rest',
      staminaCost: 0,
      // Rest is always possible, so its cost leaves at least 1 HP.
      hpCost: Math.min(passives.restHpCost, character.hp - 1),
      staminaGain:
        passives.restFull > 0 ? missingStamina : Math.min(RULES.restStamina + passives.restBonus, missingStamina),
      blocked: passives.restBlock > 0 ? blockedWith(run, fight, passives.restBlock) : undefined,
      available: true,
    },
    special: getSpecialInfo(run, fight),
  };
}

type Payment = Pick<ActionInfo, 'available' | 'reason' | 'staminaCost' | 'hpCost'>;

/** With Blood Price, HP replaces missing stamina. */
function payStamina(run: RunState, { player }: FightState, cost: number): Payment {
  const missing = cost - player.stamina;
  if (missing <= 0) return { available: true, staminaCost: cost, hpCost: 0 };
  const { missingStaminaHp } = getPassives(run);
  if (missingStaminaHp === 0) {
    return { available: false, reason: 'Not enough stamina', staminaCost: cost, hpCost: 0 };
  }
  return { staminaCost: player.stamina, ...payHp(run, missing * missingStaminaHp) };
}

function payHp({ character }: RunState, hpCost: number): Pick<ActionInfo, 'available' | 'reason' | 'hpCost'> {
  return hpCost < character.hp ? { available: true, hpCost } : { available: false, reason: 'Not enough HP', hpCost };
}

function blockedWith(run: RunState, fight: FightState, percent: number): number | undefined {
  const move = currentMove(fight);
  return move.type === 'attack' ? blockAttack(run, fight, move.damage, percent).blocked : undefined;
}

function getSpecialInfo(run: RunState, fight: FightState): ActionInfo {
  const { character } = run;
  const { player } = fight;
  const passives = getPassives(run);
  const free = { action: 'special', available: true, staminaCost: 0, hpCost: 0 } as const;
  switch (CLASSES[run.character.classId].special) {
    case 'retaliate':
      return {
        ...free,
        damage: specialDamage(run, fight, player.stored),
        blocked: passives.specialBlocks > 0 ? blockedWith(run, fight, getDefendPercent(run)) : undefined,
        ...(player.stored < 1 && { available: false, reason: 'No stored damage' }),
      };
    case 'arcaneBlast': {
      const missing = Math.max(RULES.minCharges - player.charges, 0);
      const canPay = passives.missingChargeHp > 0;
      const damage = specialDamage(run, fight, character.attack * (player.charges + (canPay ? missing : 0)));
      if (missing === 0) return { ...free, damage };
      if (canPay) return { ...free, damage, ...payHp(run, missing * passives.missingChargeHp) };
      return { ...free, damage, available: false, reason: `Needs ${RULES.minCharges} charges` };
    }
    case 'backstab': {
      const attacked = isBackstabAttacked(run, fight);
      const { attackedBackstabPercent, backstabStamina } = passives;
      // While it isn't possible, the damage of the full Backstab is shown.
      const isWeaker = attacked && attackedBackstabPercent > 0;
      const base = isWeaker
        ? (character.attack * attackedBackstabPercent) / 100
        : (character.attack * RULES.backstabPercent) / 100 + RULES.backstabBonus;
      const cost = backstabStamina > 0 ? 0 : RULES.backstabCost;
      const reason =
        attacked && !isWeaker ? 'Enemy is attacking' : player.stamina < cost ? 'Not enough stamina' : undefined;
      return {
        ...free,
        staminaCost: cost,
        staminaGain: Math.min(backstabStamina, character.maxStamina - player.stamina),
        damage: specialDamage(run, fight, base, true),
        ...(reason && { available: false, reason }),
      };
    }
  }
}

/** The enemy is about to attack, and Head Start doesn't help (any more). */
function isBackstabAttacked(run: RunState, fight: FightState): boolean {
  const ignoresIntent = getPassives(run).headStart > 0 && fight.player.specialsMade === 0;
  return currentMove(fight).type === 'attack' && !ignoresIntent;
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
  const exposed = fight.enemy.exposed ? passives.exposedPercent : 0;
  return playerDamage(run, fight, base, passives.attackPercent + exposed + situationPercent(run, fight));
}

function specialDamage(run: RunState, fight: FightState, base: number, ignoresGuard = false): number {
  const { afterRestBonus, specialPercent } = getPassives(run);
  const bonus = fight.player.restedLastTurn ? afterRestBonus : 0;
  return playerDamage(run, fight, base + bonus, specialPercent + situationPercent(run, fight), ignoresGuard);
}

const isBelow = ({ hp, maxHp }: { hp: number; maxHp: number }, percent: number) => hp * 100 < maxHp * percent;

/** Bonuses for Attack and Special that depend on how much HP is left. */
function situationPercent(run: RunState, { enemy }: FightState): number {
  const { finisherPercent, lastStandPercent } = getPassives(run);
  return (
    (isBelow(enemy, RULES.finisherBelowPercent) ? finisherPercent : 0) +
    (isBelow(run.character, RULES.lastStandBelowPercent) ? lastStandPercent : 0)
  );
}

function enemyAttackDamage(run: RunState, fight: FightState, moveDamage: number, block: number): number {
  const { enemyDamagePercent, provokedPercent } = getPassives(run);
  const { enemy } = fight;
  const enraged = enemy.hp * 2 < enemy.maxHp ? (ENEMIES[fight.enemyId].enragedPercent ?? 0) : 0;
  const provoked = enemy.provoked ? provokedPercent : 0;
  const bonus = (fight.elite ? RULES.eliteDamagePercent : 0) + enraged + enemyDamagePercent + provoked;
  return Math.ceil(((moveDamage + enemy.strength) * (100 + bonus) * (100 - block)) / 10_000);
}

/** Iron Skin comes last. What it takes off isn't blocked damage, so it can't be stored. */
function blockAttack(
  run: RunState,
  fight: FightState,
  moveDamage: number,
  blockPercent: number,
): { blocked: number; taken: number } {
  const afterBlock = enemyAttackDamage(run, fight, moveDamage, blockPercent);
  return {
    blocked: enemyAttackDamage(run, fight, moveDamage, 0) - afterBlock,
    taken: Math.max(afterBlock - getPassives(run).damageReduced, 0),
  };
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
  if (info.hpCost > 0) losePlayerHp(run, fight, info.hpCost, 0, 'cost', events);

  switch (info.action) {
    case 'attack':
      enemy.exposed = false;
      hitEnemy(run, fight, info.damage ?? 0, 'attack', events);
      player.attacksMade += 1;
      if (CLASSES[run.character.classId].special === 'arcaneBlast') gainCharges(fight, 1, events);
      break;
    case 'special':
      useSpecial(run, fight, info, events);
      break;
    case 'rest':
      changeStamina(run, fight, info.staminaGain ?? 0, events);
      gainCharges(fight, getPassives(run).chargesFromRest, events);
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

/** An effect that only one class can own is always 0 for the others, so nothing here checks the class. */
function useSpecial(run: RunState, fight: FightState, info: ActionInfo, events: GameEvent[]): void {
  const { enemy, player } = fight;
  const passives = getPassives(run);
  const provokes = passives.provokedPercent > 0 && isBackstabAttacked(run, fight);

  player.stored = Math.floor((player.stored * passives.storedKeptPercent) / 100);
  player.charges = passives.chargesKept;
  player.specialsMade += 1;
  events.push({ type: 'specialSpent', stored: player.stored, charges: player.charges });
  hitEnemy(run, fight, info.damage ?? 0, 'special', events);
  changeStamina(run, fight, info.staminaGain ?? 0, events);
  if (enemy.hp === 0) return;

  if (passives.freezingBlast > 0) {
    enemy.frozen = true;
    events.push({ type: 'enemyFrozen' });
  }
  if (provokes) {
    enemy.provoked = true;
    events.push({ type: 'enemyProvoked' });
  }
  if (passives.exposedPercent > 0) {
    enemy.exposed = true;
    events.push({ type: 'enemyExposed' });
  }
  if (passives.backstabPoisonTurns > 0) {
    enemy.poison = { damage: passives.backstabPoisonDamage, turns: passives.backstabPoisonTurns };
    events.push({ type: 'statusApplied', target: 'enemy', status: 'poison', ...enemy.poison });
  }
}

/** An Attack or a Special, with everything that heals the player for it. */
function hitEnemy(
  run: RunState,
  fight: FightState,
  amount: number,
  source: 'attack' | 'special',
  events: GameEvent[],
): void {
  const { healOnAttack, healPercent, specialHealPercent } = getPassives(run);
  const lost = damageEnemy(run, fight, amount, source, events);
  const percent = healPercent + (source === 'special' ? specialHealPercent : 0);
  const flat = source === 'attack' && lost > 0 ? healOnAttack : 0;
  healPlayer(run, Math.floor((lost * percent) / 100) + flat, events);
}

function healPlayer(run: RunState, amount: number, events: GameEvent[]): void {
  const healed = healCharacter(run.character, amount);
  if (healed > 0) events.push({ type: 'healed', target: 'player', amount: healed });
}

function gainCharges(fight: FightState, amount: number, events: GameEvent[]): void {
  const gained = Math.min(amount, RULES.maxCharges - fight.player.charges);
  if (gained <= 0) return;
  fight.player.charges += gained;
  events.push({ type: 'chargesGained', amount: gained });
}

function storeDamage(run: RunState, fight: FightState, amount: number, events: GameEvent[]): void {
  const stored = Math.min(amount, getStoredLimit(run) - fight.player.stored);
  if (stored <= 0) return;
  fight.player.stored += stored;
  events.push({ type: 'damageStored', amount: stored });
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
    case 'frozen':
      enemy.frozen = false;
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
  const { enemy, player } = fight;
  const { restBlock, specialBlocks, storesDamageTaken, thorns } = getPassives(run);
  const defends = action === 'defend' || (action === 'special' && specialBlocks > 0);
  const blockPercent = defends ? getDefendPercent(run) : action === 'rest' ? restBlock : 0;
  const { taken, blocked } = blockAttack(run, fight, move.damage, blockPercent);
  enemy.provoked = false;

  const lost = losePlayerHp(run, fight, taken, blocked, 'enemyAttack', events);
  if (run.character.hp === 0) return 'lost';

  if (CLASSES[run.character.classId].special === 'retaliate') {
    storeDamage(run, fight, (action === 'defend' ? blocked : 0) + (storesDamageTaken > 0 ? lost : 0), events);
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
    losePlayerHp(run, fight, onPlayer.damage, 0, status, events);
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

/** Returns the HP actually lost. */
function damageEnemy(
  run: RunState,
  fight: FightState,
  amount: number,
  source: DamageSource,
  events: GameEvent[],
): number {
  const lost = Math.min(amount, fight.enemy.hp);
  fight.enemy.hp -= lost;
  run.summary.damageDealt += lost;
  events.push({ type: 'damage', target: 'enemy', amount, blocked: 0, source });
  return lost;
}

function healEnemy(fight: FightState, amount: number, events: GameEvent[]): void {
  const healed = Math.min(amount, fight.enemy.maxHp - fight.enemy.hp);
  fight.enemy.hp += healed;
  if (healed > 0) events.push({ type: 'healed', target: 'enemy', amount: healed });
}

/** Damage, or a cost of the player's own effects. Returns the HP actually lost. */
function losePlayerHp(
  run: RunState,
  fight: FightState,
  amount: number,
  blocked: number,
  source: DamageSource,
  events: GameEvent[],
): number {
  const { character } = run;
  const { player } = fight;
  const { secondWindHeal, staminaRefillBelowPercent } = getPassives(run);
  const wasLow = isBelow(character, RULES.secondWindBelowPercent);
  const lost = Math.min(amount, character.hp);
  character.hp -= lost;
  events.push({ type: 'damage', target: 'player', amount, blocked, source });

  const revived = character.hp === 0 && revive(run, events);
  if (character.hp === 0) return lost;

  if (source !== 'cost' && isBelow(character, staminaRefillBelowPercent) && !player.staminaRefillUsed) {
    player.staminaRefillUsed = true;
    changeStamina(run, fight, character.maxStamina, events);
  }
  const fellLow = !wasLow && !revived && isBelow(character, RULES.secondWindBelowPercent);
  if (secondWindHeal > 0 && fellLow && !player.secondWindUsed) {
    player.secondWindUsed = true;
    healPlayer(run, secondWindHeal, events);
  }
  return lost;
}

/** Effects that happen after a won fight, before XP. */
export function healAfterFight(run: RunState, events: GameEvent[]): void {
  healPlayer(run, getPassives(run).healAfterFight, events);
}
