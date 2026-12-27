import type { ClassDef, ClassId } from '../engine/types';

export const CLASSES: Record<ClassId, ClassDef> = {
  knight: { name: 'Knight', hp: 50, attack: 6, block: 70, special: 'retaliate' },
};
