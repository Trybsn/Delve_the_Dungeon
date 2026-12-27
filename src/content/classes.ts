import type { ClassDef, ClassId, SpecialId } from '../engine/types';

import { RULES } from './rules';

export const CLASSES: Record<ClassId, ClassDef> = {
  knight: { name: 'Knight', hp: 50, attack: 6, block: 70, special: 'retaliate' },
};

export const SPECIALS: Record<SpecialId, { name: string; description: string }> = {
  retaliate: {
    name: 'Retaliate',
    description: `Damage you block with Defend is stored, up to ${RULES.retaliateLimit}. Retaliate deals all of it to the enemy and costs no stamina.`,
  },
};
