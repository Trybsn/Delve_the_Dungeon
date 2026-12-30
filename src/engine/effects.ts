import { changeStats } from './character';
import type { TextPart } from './describe';
import { describeStat, describeStats, STATS } from './describe';
import type { Character, ClassId, EffectDef, GameEvent, RunState, StatChange } from './types';

/** What upgrades, relics and Special changes do in the same way. */

/** A part of a description. Stat changes also show the value before and after, for the current character. */
export type EffectInfo = TextPart & { change?: string };

const CHANGED_STAT: Record<keyof StatChange, 'maxHp' | 'attack' | 'block' | 'maxStamina'> = {
  maxHp: 'maxHp',
  maxHpPercent: 'maxHp',
  attack: 'attack',
  block: 'block',
  blockPercent: 'block',
  blockTo: 'block',
  maxStamina: 'maxStamina',
};

function describeLasting({ description, drawback }: EffectDef, classId: ClassId): TextPart[] {
  const text = typeof description === 'object' ? description[classId] : description;
  return [
    ...(text ? [{ text, tone: 'good' as const }] : []),
    ...(drawback ? [{ text: drawback, tone: 'bad' as const }] : []),
  ];
}

/** Everything it does, as separate good and bad parts. */
export function describeEffects(definition: EffectDef, classId: ClassId): TextPart[] {
  return [...describeStats(definition.stats ?? {}), ...describeLasting(definition, classId)];
}

export function getEffectInfos(character: Character, definition: EffectDef): EffectInfo[] {
  const { stats = {} } = definition;
  const after = { ...character };
  changeStats(after, stats);
  return [
    ...STATS.filter((key) => stats[key]).map((key) => {
      const stat = CHANGED_STAT[key];
      const unit = stat === 'block' ? '%' : '';
      return {
        ...describeStat(key, stats[key] ?? 0),
        change: `${character[stat]}${unit} → ${after[stat]}${unit}`,
      };
    }),
    ...describeLasting(definition, character.classId),
  ];
}

/** Stat changes happen once. Lasting effects work through `getPassives`. */
export function gainStats(run: RunState, { stats }: EffectDef, events: GameEvent[]): void {
  if (!stats) return;
  changeStats(run.character, stats);
  events.push({ type: 'statsChanged', change: stats });
}
