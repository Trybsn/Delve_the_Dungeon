import type { Rarity } from '../engine/types';

/** General numbers from docs/gameplay.md that don't belong to one class, enemy or upgrade. */
export const RULES = {
  startStamina: 3,
  attackCost: 1,
  defendCost: 1,
  restStamina: 2,
  retaliateLimit: 30,
  minCharges: 3,
  maxCharges: 5,
  backstabCost: 1,
  /** Of the attack value. */
  backstabPercent: 250,
  weakenPercent: 25,

  maxBlock: 90,
  minMaxHp: 10,
  minAttack: 1,
  minMaxStamina: 2,

  eliteHpPercent: 40,
  eliteDamagePercent: 25,
  finisherBelowPercent: 30,

  xpPerLevel: 20,
  fightXp: 10,
  eliteXp: 20,

  optionsPerOffer: 3,

  mapRows: 5,
  minChambersPerRow: 2,
  maxChambersPerRow: 3,
  firstEliteRow: 3,
} as const;

export const RARITY_WEIGHTS: Record<Rarity, number> = { common: 65, uncommon: 27, rare: 8 };

/** The first row always contains regular fights, so these don't apply to it. */
export const CHAMBER_WEIGHTS = { fight: 50, event: 35, elite: 15 } as const;
