import type { RelicDef, RelicId } from '../engine/types';

import { lasting, namingSpecial, percentMore } from './lasting';
import { RULES } from './rules';

const REST_HP = 2;
const PAW_UPGRADES = 3;
const AEGIS_COST = 1;

/** Each relic can be owned once. */
export const RELICS: Record<RelicId, RelicDef> = {
  giantsBelt: { name: "Giant's Belt", stats: { maxHp: 25 } },
  warBanner: { name: 'War Banner', stats: { attack: 5 } },
  ironSkin: {
    name: 'Iron Skin',
    ...lasting(
      { damageReduced: 2 },
      ({ damageReduced }) => `Every enemy attack deals ${damageReduced} less damage to you`,
    ),
  },
  endlessFlask: {
    name: 'Endless Flask',
    stats: { maxStamina: 1 },
    ...lasting({ restFull: 1 }, () => 'Rest restores all stamina'),
  },
  phoenixFeather: {
    name: 'Phoenix Feather',
    ...lasting(
      { revivePercent: 30 },
      ({ revivePercent }) => `Once per run, return with ${revivePercent}% HP instead of dying`,
    ),
  },
  runedFocus: {
    name: 'Runed Focus',
    ...lasting({ specialPercent: 40 }, ({ specialPercent }) =>
      namingSpecial((special) => `${special} deals ${percentMore(specialPercent)}`),
    ),
  },
  frozenHourglass: {
    name: 'Frozen Hourglass',
    ...lasting({ firstActionCancelled: 1 }, () => "The enemy's first action in each fight is cancelled"),
  },

  // Risky
  vampireFang: {
    name: 'Vampire Fang',
    risky: true,
    stats: { maxHpPercent: -50 },
    ...lasting({ healPercent: 35 }, ({ healPercent }) =>
      namingSpecial((special) => `Attack and ${special} heal you for ${healPercent}% of the damage they deal`),
    ),
  },
  executionersAxe: {
    name: "Executioner's Axe",
    risky: true,
    ...lasting(
      { attackPercent: 100, attackCostBonus: 1 },
      ({ attackPercent }) => `Attack deals ${percentMore(attackPercent)}`,
      ({ attackCostBonus }) => `Attack costs ${RULES.attackCost + attackCostBonus} stamina`,
    ),
  },
  berserkerMask: { name: 'Berserker Mask', risky: true, stats: { attack: 9, blockPercent: -50 } },
  glassCrown: {
    name: 'Glass Crown',
    risky: true,
    ...lasting(
      { specialPercent: 100, enemyDamagePercent: 25 },
      ({ specialPercent }) => namingSpecial((special) => `${special} deals ${percentMore(specialPercent)}`),
      ({ enemyDamagePercent }) => `Enemy attacks deal ${percentMore(enemyDamagePercent)} to you`,
    ),
  },
  restlessHeart: {
    name: 'Restless Heart',
    risky: true,
    stats: { maxStamina: 3 },
    passives: { restHpCost: REST_HP },
    drawback: `Each Rest costs ${REST_HP} HP`,
  },
  leadBoots: {
    name: 'Lead Boots',
    risky: true,
    mainlyBlock: true,
    stats: { block: 20, maxHp: 10, maxStamina: -1 },
  },
  demonContract: {
    name: 'Demon Contract',
    risky: true,
    stats: { attack: 8, maxHp: 15 },
    passives: { noLevelHeal: 1 },
    drawback: 'Level-ups no longer heal you',
  },
  monkeysPaw: {
    name: "Monkey's Paw",
    risky: true,
    stats: { maxHpPercent: -30 },
    randomUpgrades: PAW_UPGRADES,
    description: `Immediately gain ${PAW_UPGRADES} random upgrades`,
  },
  aegis: {
    name: 'Aegis',
    risky: true,
    classId: 'knight',
    stats: { blockTo: 100 },
    passives: { defendCostBonus: AEGIS_COST },
    drawback: `Defend costs ${RULES.defendCost + AEGIS_COST} stamina`,
  },
};
