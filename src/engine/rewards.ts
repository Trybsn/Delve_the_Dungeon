import { RELICS } from '../content/relics';
import { REWARDS } from '../content/rewards';
import { RULES } from '../content/rules';
import { SPECIAL_CHANGES } from '../content/specialChanges';

import { canChangeStats } from './character';
import type { TextPart } from './describe';
import type { EffectInfo } from './effects';
import { describeEffects, gainStats, getEffectInfos } from './effects';
import { pickOne } from './rng';
import type { ClassId, GameEvent, RelicDef, RelicId, RewardId, RunState, SpecialChangeId } from './types';
import { gainRandomUpgrade } from './upgrades';

const isRelic = (id: RewardId): id is RelicId => id in RELICS;

/** Changes to the player's Special that they don't have yet. */
export function getMissingSpecialChanges(run: RunState): SpecialChangeId[] {
  return (Object.keys(SPECIAL_CHANGES) as SpecialChangeId[]).filter(
    (id) => SPECIAL_CHANGES[id].classId === run.character.classId && !run.specialChanges.includes(id),
  );
}

function getPossibleRelics(run: RunState): RelicId[] {
  const { character } = run;
  return (Object.keys(RELICS) as RelicId[]).filter((id) => {
    const { classId, mainlyBlock, stats = {} }: RelicDef = RELICS[id];
    return (
      !run.relics.includes(id) &&
      (!classId || classId === character.classId) &&
      !(mainlyBlock && character.block >= RULES.maxBlock) &&
      canChangeStats(character, stats)
    );
  });
}

/** A Special change and a relic, or two relics if the player has every change. */
export function rollRewards(run: RunState): RewardId[] {
  const changes = getMissingSpecialChanges(run);
  const relics = getPossibleRelics(run);
  if (changes.length > 0) return [pickOne(run.rng, changes), pickOne(run.rng, relics)];
  const first = pickOne(run.rng, relics);
  const others = relics.filter((id) => id !== first && !(RELICS[first].risky && RELICS[id].risky));
  return [first, pickOne(run.rng, others)];
}

export function gainReward(run: RunState, id: RewardId, events: GameEvent[]): void {
  if (isRelic(id)) run.relics.push(id);
  else run.specialChanges.push(id);
  events.push({ type: 'rewardGained', rewardId: id });
  gainStats(run, REWARDS[id], events);
  const upgrades = isRelic(id) ? (RELICS[id].randomUpgrades ?? 0) : 0;
  for (let i = 0; i < upgrades; i++) gainRandomUpgrade(run, events);
}

/** From the Old Master. It can be a Risky one. */
export function gainRandomSpecialChange(run: RunState, events: GameEvent[]): void {
  gainReward(run, pickOne(run.rng, getMissingSpecialChanges(run)), events);
}

/** Everything a reward does, as separate good and bad parts. */
export function describeReward(id: RewardId, classId: ClassId): TextPart[] {
  return describeEffects(REWARDS[id], classId);
}

export interface RewardInfo {
  id: RewardId;
  name: string;
  kind: 'special' | 'relic';
  effects: EffectInfo[];
}

export function getRewardInfo(run: RunState, id: RewardId): RewardInfo {
  return {
    id,
    name: REWARDS[id].name,
    kind: isRelic(id) ? 'relic' : 'special',
    effects: getEffectInfos(run.character, REWARDS[id]),
  };
}
