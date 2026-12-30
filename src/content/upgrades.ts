import type { Passives, Rarity, StatChange, UpgradeDef, UpgradeId } from '../engine/types';

import { RULES } from './rules';

/** An upgrade whose whole effect is a stat change. */
function statUpgrade(name: string, rarity: Rarity, stats: StatChange, extra: Partial<UpgradeDef> = {}): UpgradeDef {
  return { name, rarity, stats, ...extra };
}

/** An upgrade with one lasting effect. The text receives the same number as the rules. */
function passiveUpgrade(
  name: string,
  rarity: Rarity,
  passive: keyof Passives,
  value: number,
  describe: (value: number) => string,
  extra: Partial<UpgradeDef> = {},
): UpgradeDef {
  return { name, rarity, passives: { [passive]: value }, description: describe(value), ...extra };
}

const turns = (count: number) => `${count} ${count === 1 ? 'turn' : 'turns'}`;

const REST_BONUS = 1;
const REST_BLOCK = 30;

export const UPGRADES: Record<UpgradeId, UpgradeDef> = {
  // Common
  vitality: statUpgrade('Vitality', 'common', { maxHp: 10 }),
  might: statUpgrade('Might', 'common', { attack: 2 }),
  fortify: statUpgrade('Fortify', 'common', { block: 4, maxHp: 4 }, { mainlyBlock: true }),
  balancedTraining: statUpgrade('Balanced Training', 'common', { maxHp: 5, attack: 1, block: 2 }),
  fieldMedic: passiveUpgrade(
    'Field Medic',
    'common',
    'healAfterFight',
    5,
    (value) => `Heal ${value} HP after winning a fight`,
  ),
  firstStrike: passiveUpgrade(
    'First Strike',
    'common',
    'firstAttackBonus',
    6,
    (value) => `The first Attack of each fight deals ${value} more damage`,
  ),
  focusedStrike: passiveUpgrade(
    'Focused Strike',
    'common',
    'afterRestBonus',
    5,
    (value) => `An Attack or Special right after Rest deals ${value} more damage`,
  ),

  // Uncommon
  mastery: passiveUpgrade(
    'Mastery',
    'uncommon',
    'specialPercent',
    25,
    (value) => `Special deals ${value}% more damage`,
  ),
  thorns: passiveUpgrade(
    'Thorns',
    'uncommon',
    'thorns',
    2,
    (value) => `Every enemy attack deals ${value} damage back to the enemy`,
  ),
  quickStart: passiveUpgrade(
    'Quick Start',
    'uncommon',
    'freeAttacks',
    2,
    (value) => `The first ${value} Attacks of each fight cost no stamina`,
    { limit: 1 },
  ),
  deepBreath: {
    name: 'Deep Breath',
    rarity: 'uncommon',
    limit: 1,
    passives: { restBonus: REST_BONUS, restBlock: REST_BLOCK },
    description: `Rest restores ${REST_BONUS} more stamina and blocks ${REST_BLOCK}% of an attack`,
  },
  adrenaline: passiveUpgrade(
    'Adrenaline',
    'uncommon',
    'staminaRefillBelowPercent',
    50,
    (value) => `The first time damage leaves you below ${value}% HP in a fight, stamina is fully restored`,
    { limit: 1 },
  ),
  finisher: passiveUpgrade(
    'Finisher',
    'uncommon',
    'finisherPercent',
    30,
    (value) => `Attack and Special deal ${value}% more damage to enemies below ${RULES.finisherBelowPercent}% HP`,
    { limit: 1 },
  ),
  guardBreaker: passiveUpgrade(
    'Guard Breaker',
    'uncommon',
    'guardReversed',
    1,
    () => 'Enemy guard makes your next hit stronger instead of weaker',
    { limit: 1 },
  ),
  clearMind: passiveUpgrade(
    'Clear Mind',
    'uncommon',
    'statusTurnsReduced',
    2,
    (value) => `Poison, Burn and Weaken last ${turns(value)} less on you`,
    { limit: 1, stats: { maxHp: 5 } },
  ),
  glassEdge: statUpgrade('Glass Edge', 'uncommon', { attack: 3, maxHp: -8 }, { risky: true }),
  heavyArmour: statUpgrade(
    'Heavy Armour',
    'uncommon',
    { block: 8, maxHp: 8, attack: -2 },
    { risky: true, mainlyBlock: true },
  ),
};
