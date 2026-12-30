import type { ClassId, EffectDef, Passives } from '../engine/types';

import { CLASSES, SPECIALS } from './classes';

type Description = NonNullable<EffectDef['description']>;

/** Lasting effects with their texts, which receive the same numbers as the rules. */
export function lasting<P extends Partial<Passives>>(
  passives: P,
  good: (values: P) => Description,
  bad?: (values: P) => string,
): Pick<EffectDef, 'passives' | 'description' | 'drawback'> {
  return { passives, description: good(passives), ...(bad && { drawback: bad(passives) }) };
}

/** A text that calls the Special by its name, for example "Arcane Blast deals 25% more damage". */
export function namingSpecial(describe: (special: string) => string): Record<ClassId, string> {
  const textFor = (id: ClassId) => describe(SPECIALS[CLASSES[id].special].name);
  return { knight: textFor('knight'), mage: textFor('mage'), rogue: textFor('rogue') };
}

export const percentMore = (percent: number): string => (percent === 100 ? 'double damage' : `${percent}% more damage`);
