import type { ClassDef, ClassId, SpecialId } from '../engine/types';

import { RULES } from './rules';

export const CLASSES: Record<ClassId, ClassDef> = {
  knight: { name: 'Knight', hp: 48, attack: 8, block: 65, special: 'retaliate' },
  mage: { name: 'Mage', hp: 28, attack: 12, block: 40, special: 'arcaneBlast' },
  rogue: { name: 'Rogue', hp: 44, attack: 6, block: 50, special: 'backstab' },
};

export const SPECIALS: Record<SpecialId, { name: string; description: string }> = {
  retaliate: {
    name: 'Retaliate',
    description: `Damage you block with Defend is stored, up to ${RULES.retaliateLimit}. Retaliate deals all of it to the enemy and costs no stamina.`,
  },
  arcaneBlast: {
    name: 'Arcane Blast',
    description: `Each Attack adds 1 charge, up to ${RULES.maxCharges}. With at least ${RULES.minCharges}, Arcane Blast uses them all and deals your attack damage once for each. It costs no stamina.`,
  },
  backstab: {
    name: 'Backstab',
    description: `Deals ${RULES.backstabPercent / 100} times your attack damage +${RULES.backstabBonus} and ignores guard. It costs ${RULES.backstabCost} stamina, and only works when the enemy isn't about to attack.`,
  },
};
