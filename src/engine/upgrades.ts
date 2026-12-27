import { RARITY_WEIGHTS, RULES } from '../content/rules';
import { UPGRADES } from '../content/upgrades';

import { canChangeStats, changeStats } from './character';
import type { TextPart } from './describe';
import { describeStat, describeStats, STATS } from './describe';
import { pickOne, pickWeighted } from './rng';
import type { GameEvent, Rarity, RunState, UpgradeId } from './types';

const RARITIES: Rarity[] = ['common', 'uncommon', 'rare'];

export function canOfferUpgrade(run: RunState, id: UpgradeId): boolean {
  const upgrade = UPGRADES[id];
  if (upgrade.limit !== undefined && (run.upgrades[id] ?? 0) >= upgrade.limit) return false;
  if (upgrade.mainlyBlock && run.character.block >= RULES.maxBlock) return false;
  return canChangeStats(run.character, upgrade.stats ?? {});
}

/** Rolls one upgrade, or returns null if nothing is left to offer. */
function rollUpgrade(run: RunState, excluded: UpgradeId[], allowRisky: boolean): UpgradeId | null {
  const rolled = pickWeighted(
    run.rng,
    RARITIES.map((rarity) => RARITY_WEIGHTS[rarity]),
  );
  // The rolled rarity first, then the lower ones from the closest, then the higher ones.
  const order = [...RARITIES.slice(0, rolled + 1).reverse(), ...RARITIES.slice(rolled + 1)];
  const candidates = (Object.keys(UPGRADES) as UpgradeId[]).filter(
    (id) => !excluded.includes(id) && (allowRisky || !UPGRADES[id].risky) && canOfferUpgrade(run, id),
  );
  for (const rarity of order) {
    const matching = candidates.filter((id) => UPGRADES[id].rarity === rarity);
    if (matching.length > 0) return pickOne(run.rng, matching);
  }
  return null;
}

/** Different random upgrades for the player to choose from. */
export function rollOffer(run: RunState): UpgradeId[] {
  const options: UpgradeId[] = [];
  for (let i = 0; i < RULES.optionsPerOffer; i++) {
    const id = rollUpgrade(run, options, true);
    if (id) options.push(id);
  }
  return options;
}

export function gainUpgrade(run: RunState, id: UpgradeId, events: GameEvent[]): void {
  run.upgrades[id] = (run.upgrades[id] ?? 0) + 1;
  events.push({ type: 'upgradeGained', upgradeId: id });
  const { stats } = UPGRADES[id];
  if (stats) {
    changeStats(run.character, stats);
    events.push({ type: 'statsChanged', change: stats });
  }
}

/** Upgrades given without a choice are never Risky. */
export function gainRandomUpgrade(run: RunState, events: GameEvent[]): void {
  const id = rollUpgrade(run, [], false);
  if (id) gainUpgrade(run, id, events);
}

/** Everything an upgrade does, as separate good and bad parts. */
export function describeUpgrade(id: UpgradeId): TextPart[] {
  const { description, stats = {} } = UPGRADES[id];
  return [...describeStats(stats), ...(description ? [{ text: description, tone: 'good' as const }] : [])];
}

export interface UpgradeInfo {
  id: UpgradeId;
  name: string;
  rarity: Rarity;
  /** Stat changes also show the value before and after, for the current character. */
  effects: (TextPart & { change?: string })[];
}

export function getUpgradeInfo(run: RunState, id: UpgradeId): UpgradeInfo {
  const { name, rarity, description, stats = {} } = UPGRADES[id];
  const after = { ...run.character };
  changeStats(after, stats);
  const effects: UpgradeInfo['effects'] = STATS.filter((stat) => stats[stat]).map((stat) => {
    const unit = stat === 'block' ? '%' : '';
    return {
      ...describeStat(stat, stats[stat] ?? 0),
      change: `${run.character[stat]}${unit} → ${after[stat]}${unit}`,
    };
  });
  if (description) effects.push({ text: description, tone: 'good' });
  return { id, name, rarity, effects };
}
