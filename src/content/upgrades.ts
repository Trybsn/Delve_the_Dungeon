import type { Passives, Rarity, StatChange, UpgradeDef, UpgradeId } from '../engine/types';

import { lasting, namingSpecial, percentMore } from './lasting';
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
  describe: (value: number) => UpgradeDef['description'],
  extra: Partial<UpgradeDef> = {},
): UpgradeDef {
  return { name, rarity, passives: { [passive]: value }, description: describe(value), ...extra };
}

const turns = (count: number) => `${count} ${count === 1 ? 'turn' : 'turns'}`;

const REST_BONUS = 1;
const REST_BLOCK = 30;
const DEEP_BREATH = `Rest restores ${REST_BONUS} more stamina and blocks ${REST_BLOCK}% of the enemy's attack`;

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
  focusedStrike: passiveUpgrade('Focused Strike', 'common', 'afterRestBonus', 7, (value) =>
    namingSpecial((special) => `Attack and ${special} deal ${value} more damage right after Rest`),
  ),

  // Uncommon
  mastery: passiveUpgrade('Mastery', 'uncommon', 'specialPercent', 25, (value) =>
    namingSpecial((special) => `${special} deals ${percentMore(value)}`),
  ),
  thorns: passiveUpgrade(
    'Thorns',
    'uncommon',
    'thorns',
    2,
    (value) => `Each time an enemy attacks you, it takes ${value} damage`,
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
    description: {
      knight: `${DEEP_BREATH}, without storing it`,
      mage: DEEP_BREATH,
      rogue: DEEP_BREATH,
    },
  },
  adrenaline: passiveUpgrade(
    'Adrenaline',
    'uncommon',
    'staminaRefillBelowPercent',
    50,
    (value) => `Once per fight, when damage leaves you below ${value}% HP, restore all stamina`,
    { limit: 1 },
  ),
  finisher: passiveUpgrade(
    'Finisher',
    'uncommon',
    'finisherPercent',
    30,
    (value) =>
      namingSpecial(
        (special) =>
          `Attack and ${special} deal ${percentMore(value)} to enemies below ${RULES.finisherBelowPercent}% HP`,
      ),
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
    (value) => `Poison, Burn and Weaken on you end ${turns(value)} earlier`,
    { limit: 1, stats: { maxHp: 5 } },
  ),
  glassEdge: statUpgrade('Glass Edge', 'uncommon', { attack: 3, maxHp: -8 }, { risky: true }),
  heavyArmour: statUpgrade(
    'Heavy Armour',
    'uncommon',
    { block: 8, maxHp: 8, attack: -2 },
    { risky: true, mainlyBlock: true },
  ),

  // Rare
  endurance: statUpgrade('Endurance', 'rare', { maxStamina: 1, maxHp: 6 }, { limit: 2 }),
  leech: passiveUpgrade(
    'Leech',
    'rare',
    'healOnAttack',
    2,
    (value) => `Each Attack that deals damage heals you for ${value} HP`,
    { limit: 2 },
  ),
  lastStand: passiveUpgrade(
    'Last Stand',
    'rare',
    'lastStandPercent',
    50,
    (value) =>
      namingSpecial(
        (special) =>
          `Attack and ${special} deal ${percentMore(value)} while you are below ${RULES.lastStandBelowPercent}% HP`,
      ),
    { limit: 1 },
  ),
  secondWind: passiveUpgrade(
    'Second Wind',
    'rare',
    'secondWindHeal',
    10,
    (value) => `Once per fight, when your HP falls below ${RULES.secondWindBelowPercent}%, heal ${value} HP`,
    { limit: 1 },
  ),
  headStart: {
    name: 'Head Start',
    rarity: 'rare',
    limit: 1,
    passives: { headStart: 1 },
    description: {
      knight: `Start each fight with ${RULES.headStartStored} damage stored for Retaliate`,
      mage: `Start each fight with ${RULES.headStartCharges} Arcane Blast charge`,
      rogue: 'Your first Backstab of each fight also works against an attacking enemy',
    },
  },
  bloodPrice: {
    name: 'Blood Price',
    rarity: 'rare',
    limit: 1,
    risky: true,
    ...lasting(
      { missingStaminaHp: 2 },
      () => 'You can Attack or Defend without enough stamina',
      (value) => `Each missing stamina costs ${value.missingStaminaHp} HP`,
    ),
  },
  bloodPact: statUpgrade('Blood Pact', 'rare', { maxStamina: 2, maxHpPercent: -25 }, { limit: 1, risky: true }),
};
