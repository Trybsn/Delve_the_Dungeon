import type { SpecialChangeDef, SpecialChangeId } from '../engine/types';

import { lasting, percentMore } from './lasting';
import { RULES } from './rules';

/** Changes to the Special of one class. Each can be owned once. */
export const SPECIAL_CHANGES: Record<SpecialChangeId, SpecialChangeDef> = {
  // Knight: Retaliate
  bloodShield: {
    name: 'Blood Shield',
    classId: 'knight',
    ...lasting(
      { specialHealPercent: 25 },
      ({ specialHealPercent }) => `Retaliate heals you for ${specialHealPercent}% of the damage it deals`,
    ),
  },
  grudge: {
    name: 'Grudge',
    classId: 'knight',
    ...lasting(
      { storedLimitBonus: 30, storedKeptPercent: 50 },
      ({ storedLimitBonus, storedKeptPercent }) =>
        `You can store up to ${RULES.retaliateLimit + storedLimitBonus} damage, and ${storedKeptPercent}% of it stays stored after Retaliate`,
    ),
  },
  bulwark: {
    name: 'Bulwark',
    classId: 'knight',
    ...lasting({ specialBlocks: 1 }, () => "Retaliate also blocks like Defend, but doesn't store the blocked damage"),
  },
  martyr: {
    name: 'Martyr',
    classId: 'knight',
    risky: true,
    ...lasting(
      { storesDamageTaken: 1, defendBlockReduced: 15 },
      () => 'Damage you take from attacks is also stored for Retaliate',
      ({ defendBlockReduced }) => `−${defendBlockReduced}% block`,
    ),
  },

  // Mage: Arcane Blast
  residualMana: {
    name: 'Residual Mana',
    classId: 'mage',
    ...lasting({ chargesKept: 2 }, ({ chargesKept }) => `You keep ${chargesKept} charges after using Arcane Blast`),
  },
  frozenBlast: {
    name: 'Frozen Blast',
    classId: 'mage',
    ...lasting({ freezingBlast: 1 }, () => "Arcane Blast also cancels the enemy's action that turn"),
  },
  focus: {
    name: 'Focus',
    classId: 'mage',
    ...lasting(
      { chargesFromRest: 2 },
      ({ chargesFromRest }) => `Rest also adds ${chargesFromRest} Arcane Blast charges`,
    ),
  },
  bloodMagic: {
    name: 'Blood Magic',
    classId: 'mage',
    risky: true,
    ...lasting(
      { missingChargeHp: 5 },
      () => `Arcane Blast also works with fewer charges, and hits as if you had ${RULES.minCharges}`,
      ({ missingChargeHp }) => `Each missing charge costs ${missingChargeHp} HP`,
    ),
  },

  // Rogue: Backstab
  shadowStep: {
    name: 'Shadow Step',
    classId: 'rogue',
    ...lasting(
      { backstabStamina: 1 },
      ({ backstabStamina }) => `Backstab restores ${backstabStamina} stamina instead of costing ${RULES.backstabCost}`,
    ),
  },
  poisonedBlade: {
    name: 'Poisoned Blade',
    classId: 'rogue',
    ...lasting(
      { backstabPoisonDamage: 6, backstabPoisonTurns: 3 },
      ({ backstabPoisonDamage, backstabPoisonTurns }) =>
        `Backstab also applies Poison: ${backstabPoisonDamage} damage each turn, for ${backstabPoisonTurns} turns`,
    ),
  },
  exposedWeakness: {
    name: 'Exposed Weakness',
    classId: 'rogue',
    ...lasting(
      { exposedPercent: 150 },
      ({ exposedPercent }) => `After a Backstab, your next Attack in that fight deals ${percentMore(exposedPercent)}`,
    ),
  },
  opportunist: {
    name: 'Opportunist',
    classId: 'rogue',
    risky: true,
    ...lasting(
      { attackedBackstabPercent: 150, provokedPercent: 25 },
      ({ attackedBackstabPercent }) =>
        `Backstab also works against an attacking enemy, for ${attackedBackstabPercent / 100} times your attack damage`,
      ({ provokedPercent }) => `That attack then deals ${percentMore(provokedPercent)}`,
    ),
  },
};
