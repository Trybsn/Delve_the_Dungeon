import { RELICS } from '../content/relics';
import { RULES } from '../content/rules';
import { SPECIAL_CHANGES } from '../content/specialChanges';
import { UPGRADES } from '../content/upgrades';

import type {
  Character,
  GameEvent,
  Passives,
  RelicId,
  RunState,
  SpecialChangeId,
  StatChange,
  UpgradeId,
} from './types';

const NO_PASSIVES: Passives = {
  healAfterFight: 0,
  firstAttackBonus: 0,
  afterRestBonus: 0,
  specialPercent: 0,
  thorns: 0,
  freeAttacks: 0,
  restBonus: 0,
  restBlock: 0,
  staminaRefillBelowPercent: 0,
  finisherPercent: 0,
  guardReversed: 0,
  statusTurnsReduced: 0,
  healOnAttack: 0,
  lastStandPercent: 0,
  secondWindHeal: 0,
  headStart: 0,
  missingStaminaHp: 0,
  specialHealPercent: 0,
  storedLimitBonus: 0,
  storedKeptPercent: 0,
  specialBlocks: 0,
  storesDamageTaken: 0,
  defendBlockReduced: 0,
  chargesKept: 0,
  freezingBlast: 0,
  chargesFromRest: 0,
  missingChargeHp: 0,
  backstabStamina: 0,
  backstabPoisonDamage: 0,
  backstabPoisonTurns: 0,
  exposedPercent: 0,
  attackedBackstabPercent: 0,
  provokedPercent: 0,
  damageReduced: 0,
  restFull: 0,
  revivePercent: 0,
  firstActionCancelled: 0,
  healPercent: 0,
  attackPercent: 0,
  attackCostBonus: 0,
  defendCostBonus: 0,
  enemyDamagePercent: 0,
  restHpCost: 0,
  noLevelHeal: 0,
};

interface KnownPassives {
  upgradeCount: number;
  relics: RelicId[];
  relicCount: number;
  specialChanges: SpecialChangeId[];
  changeCount: number;
  passives: Passives;
}

/** Remembered for each run, because the rules ask for the lasting effects many times in every turn. */
const known = new WeakMap<RunState['upgrades'], KnownPassives>();

/** All lasting effects of the run, added together. */
export function getPassives({ upgrades, relics, specialChanges }: RunState): Readonly<Passives> {
  // All three can only grow, so their size shows whether something was gained since the last time.
  const upgradeCount = Object.values(upgrades).reduce((sum, count) => sum + count, 0);
  const last = known.get(upgrades);
  if (
    last?.upgradeCount === upgradeCount &&
    last.relics === relics &&
    last.relicCount === relics.length &&
    last.specialChanges === specialChanges &&
    last.changeCount === specialChanges.length
  ) {
    return last.passives;
  }
  const passives = addPassives(upgrades, relics, specialChanges);
  known.set(upgrades, {
    upgradeCount,
    relics,
    relicCount: relics.length,
    specialChanges,
    changeCount: specialChanges.length,
    passives,
  });
  return passives;
}

function addPassives(upgrades: RunState['upgrades'], relics: RelicId[], specialChanges: SpecialChangeId[]): Passives {
  const total = { ...NO_PASSIVES };
  const add = (passives: Partial<Passives> = {}, count = 1) => {
    for (const [key, value] of Object.entries(passives)) total[key as keyof Passives] += value * count;
  };
  for (const [id, count] of Object.entries(upgrades)) add(UPGRADES[id as UpgradeId].passives, count);
  for (const id of relics) add(RELICS[id].passives);
  for (const id of specialChanges) add(SPECIAL_CHANGES[id].passives);
  return total;
}

/** How much of an attack Defend blocks. */
export function getDefendPercent(run: RunState): number {
  return Math.max(run.character.block - getPassives(run).defendBlockReduced, 0);
}

const percentOf = (value: number, percent: number) => Math.round((value * percent) / 100);

/** The stats after a change, without checking their minimums. */
function changedStats({ maxHp, attack, block, maxStamina }: Character, change: StatChange) {
  const flatBlock = change.block ?? 0;
  // Aegis goes above the limit, and later upgrades must not bring it back down.
  const limitedBlock = flatBlock > 0 ? Math.max(block, Math.min(block + flatBlock, RULES.maxBlock)) : block + flatBlock;
  return {
    maxHp: percentOf(maxHp, 100 + (change.maxHpPercent ?? 0)) + (change.maxHp ?? 0),
    attack: attack + (change.attack ?? 0),
    block: change.blockTo ?? percentOf(limitedBlock, 100 + (change.blockPercent ?? 0)),
    maxStamina: maxStamina + (change.maxStamina ?? 0),
  };
}

/** False if the change would push a stat below its minimum. */
export function canChangeStats(character: Character, change: StatChange): boolean {
  const after = changedStats(character, change);
  const allowed = (stat: keyof typeof after, min: number) => after[stat] >= character[stat] || after[stat] >= min;
  return (
    allowed('maxHp', RULES.minMaxHp) &&
    allowed('attack', RULES.minAttack) &&
    allowed('block', 0) &&
    allowed('maxStamina', RULES.minMaxStamina)
  );
}

export function changeStats(character: Character, change: StatChange): void {
  if (!canChangeStats(character, change)) throw new Error('This change would push a stat below its minimum');
  const after = changedStats(character, change);
  const gainedHp = Math.max(after.maxHp - character.maxHp, 0);
  Object.assign(character, after, { hp: Math.min(character.hp + gainedHp, after.maxHp) });
}

/** Returns the HP actually healed. */
export function healCharacter(character: Character, amount: number): number {
  const healed = Math.min(amount, character.maxHp - character.hp);
  character.hp += healed;
  return healed;
}

export function canRevive(run: RunState): boolean {
  return !run.phoenixUsed && getPassives(run).revivePercent > 0;
}

/** Called when HP is 0. Returns true if the player returns instead of dying. */
export function revive(run: RunState, events: GameEvent[]): boolean {
  if (!canRevive(run)) return false;
  const { character } = run;
  run.phoenixUsed = true;
  character.hp = Math.max(percentOf(character.maxHp, getPassives(run).revivePercent), 1);
  events.push({ type: 'revived', hp: character.hp });
  return true;
}
