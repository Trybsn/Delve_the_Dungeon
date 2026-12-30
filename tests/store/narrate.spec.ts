import { describe, expect, test } from 'vitest';

import { play, startFight } from '../engine/helpers';

import { createRun } from '@/engine';
import { describeDefeat, describeResult } from '@/views/run/narrate';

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

  test('a defeat names its cause', () => {
    expect(describeDefeat(startFight({ enemy: 'bat', elite: true }))).toBe('Elite Bat defeated you.');
    const run = createRun('knight', 1);
    run.phase = { type: 'event', eventId: 'gambler' };
    expect(describeDefeat(run)).toBe('The Gambler took your last HP.');
  });
});
