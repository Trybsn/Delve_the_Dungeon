import { describe, expect, test } from 'vitest';

import { play, startFight } from '../engine/helpers';

import { createRun } from '@/engine';
import { describeDefeat, describeResult } from '@/views/run/narrate';

describe('messages', () => {
  test('a won fight with a level-up stays short', () => {
    const { events } = play(startFight({ character: { hp: 10, xp: 10 }, enemyState: { hp: 1 } }), 'attack');
    expect(describeResult(events, 'slime').map(({ text }) => text)).toEqual(['Slime defeated', '+10 XP']);
  });

  test('a defeat names its cause', () => {
    expect(describeDefeat(startFight({ enemy: 'bat', elite: true }))).toBe('Elite Bat defeated you.');
    const run = createRun('knight', 1);
    run.phase = { type: 'event', eventId: 'gambler' };
    expect(describeDefeat(run)).toBe('The Gambler took your last HP.');
  });
});
