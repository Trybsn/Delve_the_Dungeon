import { describe, expect, test } from 'vitest';

import type { FightSetup } from '../engine/helpers';
import { play, startFight } from '../engine/helpers';

import { applyChoice, createRun } from '@/engine';
import { describeDefeat, describeResult, describeTurn } from '@/views/run/narrate';

describe('messages', () => {
  test('a won fight with a level-up says how much was healed', () => {
    const { events } = play(startFight({ character: { hp: 10, xp: 10 }, enemyState: { hp: 1 } }), 'attack');
    expect(describeResult(events, 'slime').map(({ text }) => text)).toEqual(['Slime defeated', '+10 XP', '+15 HP']);
  });

  test('a defeated boss says that the player is healed', () => {
    const { events } = play(
      startFight({ enemy: 'slimeKing', character: { hp: 10 }, enemyState: { hp: 1 }, upgrades: { fieldMedic: 1 } }),
      'attack',
    );
    expect(describeResult(events, 'slimeKing').map(({ text }) => text)).toEqual([
      'Slime King defeated',
      '+5 HP',
      'Fully healed',
    ]);
  });

  test("a reward is named, and Monkey's Paw counts its upgrades to fit on one line", () => {
    const run = createRun('knight', 1);
    run.phase = { type: 'reward', options: ['berserkerMask', 'monkeysPaw'] };
    const textsOf = (rewardId: 'berserkerMask' | 'monkeysPaw') =>
      describeResult(applyChoice(run, { type: 'reward', rewardId }).events).map(({ text }) => text);
    expect(textsOf('berserkerMask')).toEqual(['You gain Berserker Mask']);
    expect(textsOf('monkeysPaw')).toEqual(["You gain Monkey's Paw", '+3 upgrades']);
  });

  test('the Old Master says what was learned', () => {
    const run = createRun('knight', 1);
    run.phase = { type: 'event', eventId: 'oldMaster' };
    const { events } = applyChoice(run, { type: 'event', choiceId: 'learn' });
    const texts = describeResult(events).map(({ text }) => text);
    expect(texts[0]).toBe('−8 max HP');
    expect(texts[1]).toMatch(/^You gain (Blood Shield|Grudge|Bulwark|Martyr)$/);
  });

  test('a turn tells what relics and costs did', () => {
    const turn = (setup: FightSetup, action: 'attack' | 'rest') =>
      describeTurn(play(startFight(setup), action).events, 'slime');
    expect(turn({ relics: ['frozenHourglass'] }, 'rest')).toBe("You rest. Slime can't act.");
    expect(turn({ relics: ['phoenixFeather'], character: { hp: 3 } }, 'rest')).toBe(
      'You rest. Slime deals 6 damage. The Phoenix Feather brings you back.',
    );
    expect(turn({ upgrades: { bloodPrice: 1 }, playerState: { stamina: 0 } }, 'attack')).toBe(
      'You pay 2 HP. You deal 8 damage. Slime deals 6.',
    );
  });

  test('a defeat names its cause', () => {
    expect(describeDefeat(startFight({ enemy: 'bat', elite: true }))).toBe('Elite Bat defeated you.');
    const run = createRun('knight', 1);
    run.phase = { type: 'event', eventId: 'gambler' };
    expect(describeDefeat(run)).toBe('The Gambler took your last HP.');
  });
});
