import { describe, expect, test } from 'vitest';

import { createTestRun, play, startFight } from './helpers';

import { RELICS } from '@/content/relics';
import { REWARDS } from '@/content/rewards';
import { SPECIAL_CHANGES } from '@/content/specialChanges';
import type { ClassId, RelicId, RewardId, RunState, SpecialChangeId } from '@/engine';
import { applyChoice, createRun, describeReward, getEventChoices, getRewardInfo } from '@/engine';
import { rollRewards } from '@/engine/rewards';

const isRelic = (id: RewardId): id is RelicId => id in RELICS;
const RELIC_IDS = Object.keys(RELICS) as RelicId[];
const CHANGE_IDS = Object.keys(SPECIAL_CHANGES) as SpecialChangeId[];
const changesOf = (classId: ClassId) => CHANGE_IDS.filter((id) => SPECIAL_CHANGES[id].classId === classId);

/** The offers of many different runs. */
function offersOf(classId: ClassId, change: (run: RunState) => void = () => {}): RewardId[][] {
  return Array.from({ length: 600 }, (_, seed) => {
    const run = createRun(classId, seed);
    change(run);
    return rollRewards(run);
  });
}

describe('boss rewards', () => {
  test('every class has 4 changes to its Special, one of them Risky', () => {
    for (const classId of ['knight', 'mage', 'rogue'] as const) {
      expect(changesOf(classId)).toHaveLength(4);
      expect(changesOf(classId).filter((id) => SPECIAL_CHANGES[id].risky)).toHaveLength(1);
    }
    expect(RELIC_IDS).toHaveLength(16);
  });

  test.each(['knight', 'mage', 'rogue'] as const)('offer the %s one of its changes and one relic', (classId) => {
    const offers = offersOf(classId);
    for (const [change, relic] of offers) {
      expect(changesOf(classId)).toContain(change);
      expect(isRelic(relic)).toBe(true);
    }
    const offered = new Set(offers.flat());
    expect(offered.has('aegis')).toBe(classId === 'knight');
    expect(offered.size).toBe(4 + (classId === 'knight' ? 16 : 15));
  });

  test('leave out what the player already has', () => {
    const offered = new Set(
      offersOf('mage', (run) => {
        run.relics = ['ironSkin'];
        run.specialChanges = ['focus'];
      }).flat(),
    );
    expect(offered.has('ironSkin')).toBe(false);
    expect(offered.has('focus')).toBe(false);
  });

  test('are two relics if the player has every change, at most one of them Risky', () => {
    const offers = offersOf('rogue', (run) => {
      run.specialChanges = changesOf('rogue');
    });
    for (const offer of offers) {
      expect(offer).toHaveLength(2);
      expect(offer[0]).not.toBe(offer[1]);
      expect(offer.every(isRelic)).toBe(true);
      expect(offer.filter((id) => isRelic(id) && RELICS[id].risky).length).toBeLessThanOrEqual(1);
    }
  });

  test('leave out Lead Boots at the block limit, and relics that would push a stat too low', () => {
    const offered = new Set(
      offersOf('knight', (run) => Object.assign(run.character, { block: 75, maxHp: 13, hp: 13 })).flat(),
    );
    for (const id of ['leadBoots', 'vampireFang', 'monkeysPaw'] as const) expect(offered.has(id)).toBe(false);
    expect(offered.has('aegis')).toBe(true);
  });

  test('are chosen before the next floor, and only offered ones can be taken', () => {
    const before = startFight({ enemy: 'slimeKing', enemyState: { hp: 1 }, character: { hp: 10 } });
    const { run, events } = play(before, 'attack');
    expect(run).toMatchObject({ floor: 1, character: { hp: 50 } });
    expect(events.at(-1)).toEqual({ type: 'rewardOffered' });
    if (run.phase.type !== 'reward') throw new Error('Expected a reward');
    expect(run.phase.options).toHaveLength(2);

    run.phase.options = ['grudge', 'giantsBelt'];
    expect(() => applyChoice(run, { type: 'reward', rewardId: 'warBanner' })).toThrow();
    const change = applyChoice(run, { type: 'reward', rewardId: 'grudge' });
    expect(change.run).toMatchObject({ floor: 2, visited: [], phase: { type: 'map' }, specialChanges: ['grudge'] });
    expect(change.events[0]).toEqual({ type: 'rewardGained', rewardId: 'grudge' });
    expect(change.events.at(-1)).toEqual({ type: 'floorReached', floor: 2 });
    const relic = applyChoice(run, { type: 'reward', rewardId: 'giantsBelt' }).run;
    expect(relic).toMatchObject({ relics: ['giantsBelt'], character: { hp: 75, maxHp: 75 } });
  });
});

describe('the Old Master', () => {
  const meet = (seed = 1) => {
    const run = createTestRun(seed);
    run.phase = { type: 'event', eventId: 'oldMaster' };
    return run;
  };

  test('teaches a random change of the own class for 8 max HP', () => {
    const learned = new Set<string>();
    for (let seed = 0; seed < 100; seed++) {
      const { run } = applyChoice(meet(seed), { type: 'event', choiceId: 'learn' });
      expect(run.character.maxHp).toBe(42);
      expect(run.specialChanges).toHaveLength(1);
      learned.add(run.specialChanges[0]);
    }
    expect(learned).toEqual(new Set(changesOf('knight')));
  });

  test('spars for 10 XP', () => {
    expect(applyChoice(meet(), { type: 'event', choiceId: 'spar' }).run.character).toMatchObject({ xp: 10, maxHp: 50 });
  });

  test('only offers to spar if the player has every change', () => {
    const run = meet();
    expect(getEventChoices(run, 'oldMaster').map(({ id }) => id)).toEqual(['learn', 'spar']);
    run.specialChanges = changesOf('knight');
    expect(getEventChoices(run, 'oldMaster').map(({ id }) => id)).toEqual(['spar']);
    expect(() => applyChoice(run, { type: 'event', choiceId: 'learn' })).toThrow();
  });
});

describe('descriptions of rewards', () => {
  const ALL: RewardId[] = [...RELIC_IDS, ...CHANGE_IDS];

  test('exist for every reward, and only Risky ones have a bad part', () => {
    for (const id of ALL) {
      const { classId = 'mage' } = REWARDS[id];
      const parts = describeReward(id, classId);
      expect(parts.length).toBeGreaterThan(0);
      const risky = isRelic(id) ? RELICS[id].risky : SPECIAL_CHANGES[id].risky;
      expect(parts.some(({ tone }) => tone === 'bad')).toBe(risky ?? false);
      expect(parts.some(({ tone }) => tone === 'good')).toBe(true);
      expect(parts.map(({ text }) => text).join(' ')).not.toMatch(/risky|undefined|NaN/i);
    }
  });

  test('call the Special by its name', () => {
    for (const id of ALL) {
      for (const classId of ['knight', 'mage', 'rogue'] as const) {
        const { classId: owner = classId } = REWARDS[id];
        if (owner !== classId) continue;
        const text = describeReward(id, classId)
          .map((part) => part.text)
          .join('. ');
        expect(text).not.toMatch(/Special/);
        if (/charge/.test(text)) expect(text).toContain('Arcane Blast');
        if (/\bstored?\b/.test(text)) expect(text).toContain('Retaliate');
      }
    }
    expect(describeReward('runedFocus', 'mage')[0].text).toBe('Arcane Blast deals 40% more damage');
    expect(describeReward('focus', 'mage')[0].text).toBe('Rest also adds 2 Arcane Blast charges');
    const learn = getEventChoices(createTestRun(), 'oldMaster')[0];
    expect(learn.description[0].at(-1)?.text).toBe('+1 random change to Retaliate');
  });

  test('show the values before and after a change', () => {
    const run = createTestRun();
    expect(getRewardInfo(run, 'berserkerMask')).toEqual({
      id: 'berserkerMask',
      name: 'Berserker Mask',
      kind: 'relic',
      effects: [
        { text: '+9 attack damage', tone: 'good', change: '8 → 17' },
        { text: 'Lose 50% of your block', tone: 'bad', change: '60% → 30%' },
      ],
    });
    expect(getRewardInfo(run, 'aegis').effects[0]).toMatchObject({ tone: 'good', change: '60% → 100%' });
    expect(getRewardInfo(run, 'grudge').kind).toBe('special');
  });
});
