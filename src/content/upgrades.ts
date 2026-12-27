import { describeStats } from '../engine/describe';
import type { Passives, Rarity, StatChange, UpgradeDef, UpgradeId } from '../engine/types';

import { RULES } from './rules';

/** An upgrade whose whole effect is a stat change, so its text can be written from the numbers. */
function statUpgrade(name: string, rarity: Rarity, stats: StatChange, extra: Partial<UpgradeDef> = {}): UpgradeDef {
  return { name, rarity, stats, description: describeStats(stats), ...extra };
}

/** A stat upgrade with a real downside, which is described separately. */
function riskyUpgrade(
  name: string,
  rarity: Rarity,
  benefit: StatChange,
  cost: StatChange,
  extra: Partial<UpgradeDef> = {},
): UpgradeDef {
  return {
    name,
    rarity,
    stats: { ...benefit, ...cost },
    description: describeStats(benefit),
    downside: describeStats(cost),
    ...extra,
  };
}

/** An upgrade with one lasting effect. The text receives the same number as the rules. */
function passiveUpgrade(
  name: string,
  rarity: Rarity,
  passive: keyof Passives,
  value: number,
  describe: (value: number) => string,
  limit?: number,
): UpgradeDef {
  return { name, rarity, passives: { [passive]: value }, description: describe(value), limit };
}

const turns = (count: number) => `${count} ${count === 1 ? 'turn' : 'turns'}`;

export const UPGRADES: Record<UpgradeId, UpgradeDef> = {
  // Common
  vitality: statUpgrade('Vitality', 'common', { maxHp: 12 }),
  might: statUpgrade('Might', 'common', { attack: 3 }),
  fortify: statUpgrade('Fortify', 'common', { block: 5 }, { mainlyBlock: true }),
  balancedTraining: statUpgrade('Balanced Training', 'common', { maxHp: 6, attack: 1, block: 2 }),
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
    'attackAfterRestBonus',
    4,
    (value) => `An Attack made right after Rest deals ${value} more damage`,
  ),

  // Uncommon
  mastery: passiveUpgrade(
    'Mastery',
    'uncommon',
    'specialPercent',
    20,
    (value) => `Special deals ${value}% more damage`,
  ),
  thorns: passiveUpgrade(
    'Thorns',
    'uncommon',
    'thorns',
    4,
    (value) => `Defending against an attack deals ${value} damage back`,
  ),
  quickStart: passiveUpgrade(
    'Quick Start',
    'uncommon',
    'freeAttacks',
    1,
    () => 'The first Attack of each fight costs no stamina',
    1,
  ),
  deepBreath: passiveUpgrade(
    'Deep Breath',
    'uncommon',
    'restBonus',
    1,
    (value) => `Rest restores ${value} more stamina`,
    1,
  ),
  adrenaline: passiveUpgrade(
    'Adrenaline',
    'uncommon',
    'staminaRefillBelowPercent',
    30,
    (value) => `The first time HP falls below ${value}% in a fight, stamina is fully restored`,
    1,
  ),
  finisher: passiveUpgrade(
    'Finisher',
    'uncommon',
    'finisherPercent',
    30,
    (value) => `Attack deals ${value}% more damage to enemies below ${RULES.finisherBelowPercent}% HP`,
    1,
  ),
  guardBreaker: passiveUpgrade(
    'Guard Breaker',
    'uncommon',
    'guardIgnoredPercent',
    50,
    (value) => `Enemy guard is ${value}% less effective against you`,
    1,
  ),
  clearMind: passiveUpgrade(
    'Clear Mind',
    'uncommon',
    'statusTurnsReduced',
    1,
    (value) => `Poison, Burn and Weaken last ${turns(value)} less on you`,
    1,
  ),
  glassEdge: riskyUpgrade('Glass Edge', 'uncommon', { attack: 6 }, { maxHp: -10 }),
  heavyArmour: riskyUpgrade('Heavy Armour', 'uncommon', { block: 12 }, { attack: -2 }, { mainlyBlock: true }),
};
