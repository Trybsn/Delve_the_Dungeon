import { RARITY_WEIGHTS, RULES } from '../content/rules';
import { UPGRADES } from '../content/upgrades';

import { canChangeStats } from './character';
import type { TextPart } from './describe';
import type { EffectInfo } from './effects';
import { describeEffects, gainStats, getEffectInfos } from './effects';
import { pickOne, pickWeighted } from './rng';
import type { ClassId, GameEvent, Rarity, RunState, UpgradeId } from './types';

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
  gainStats(run, UPGRADES[id], events);
}

/** Upgrades given without a choice are never Risky. */
export function gainRandomUpgrade(run: RunState, events: GameEvent[]): void {
  const id = rollUpgrade(run, [], false);
  if (id) gainUpgrade(run, id, events);
}

/** Everything an upgrade does, as separate good and bad parts. */
export function describeUpgrade(id: UpgradeId, classId: ClassId): TextPart[] {
  return describeEffects(UPGRADES[id], classId);
}

export interface UpgradeInfo {
  id: UpgradeId;
  name: string;
  rarity: Rarity;
  effects: EffectInfo[];
}

export function getUpgradeInfo(run: RunState, id: UpgradeId): UpgradeInfo {
  const { name, rarity } = UPGRADES[id];
  return { id, name, rarity, effects: getEffectInfos(run.character, UPGRADES[id]) };
}
