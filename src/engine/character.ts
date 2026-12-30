import { RULES } from '../content/rules';
import { UPGRADES } from '../content/upgrades';

import type { Character, Passives, RunState, StatChange, UpgradeId } from './types';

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
};

/** All lasting effects of the run, added together. */
export function getPassives(run: RunState): Passives {
  const total = { ...NO_PASSIVES };
  for (const [id, count] of Object.entries(run.upgrades)) {
    const passives = UPGRADES[id as UpgradeId].passives ?? {};
    for (const [key, value] of Object.entries(passives)) {
      total[key as keyof Passives] += value * count;
    }
  }
  return total;
}

/** False if the change would push a stat below its minimum. */
export function canChangeStats(character: Character, change: StatChange): boolean {
  const allowed = (current: number, delta: number | undefined, min: number) => !delta || current + delta >= min;
  return (
    allowed(character.maxHp, change.maxHp, RULES.minMaxHp) &&
    allowed(character.attack, change.attack, RULES.minAttack) &&
    allowed(character.block, change.block, 0) &&
    allowed(character.maxStamina, change.maxStamina, RULES.minMaxStamina)
  );
}

export function changeStats(character: Character, change: StatChange): void {
  if (!canChangeStats(character, change)) throw new Error('This change would push a stat below its minimum');
  const maxHp = change.maxHp ?? 0;
  character.maxHp += maxHp;
  character.hp = Math.min(character.hp + Math.max(maxHp, 0), character.maxHp);
  character.attack += change.attack ?? 0;
  character.block = Math.min(character.block + (change.block ?? 0), RULES.maxBlock);
  character.maxStamina += change.maxStamina ?? 0;
}

/** Returns the HP actually healed. */
export function healCharacter(character: Character, amount: number): number {
  const healed = Math.min(amount, character.maxHp - character.hp);
  character.hp += healed;
  return healed;
}
