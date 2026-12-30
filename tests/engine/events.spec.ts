import { describe, expect, test } from 'vitest';

import { createTestRun } from './helpers';

import { EVENTS } from '@/content/events';
import type { Character, EventId, RunState } from '@/engine';
import { applyChoice, getEventChoices } from '@/engine';

function atEvent(eventId: EventId, character: Partial<Character> = {}, seed = 1): RunState {
  const run = createTestRun(seed);
  Object.assign(run.character, character);
  run.phase = { type: 'event', eventId };
  return run;
}
const choose = (run: RunState, choiceId: string) => applyChoice(run, { type: 'event', choiceId }).run;
const info = (run: RunState, eventId: EventId, id: string) =>
  getEventChoices(run, eventId).find((choice) => choice.id === id)!;

describe('certain choices', () => {
  test.each<[EventId, string, Partial<Character>]>([
    ['healingFountain', 'drink', { hp: 38 }], // 35% of 50 is 17.5, rounded to the nearest number
    ['healingFountain', 'bathe', { hp: 28, maxHp: 58 }], // max HP also raises HP
    ['bloodAltar', 'small', { hp: 12, attack: 10 }],
    ['bloodAltar', 'leave', { hp: 20, attack: 8 }],
    ['trappedChest', 'disarm', { hp: 20, maxHp: 55 }],
    ['woundedTraveller', 'supplies', { hp: 32, maxHp: 50 }],
    ['cursedIdol', 'take', { hp: 20, maxHp: 38, attack: 11 }],
    ['trainingDummy', 'strikes', { attack: 9 }],
    ['trainingDummy', 'guarding', { block: 64 }],
    ['trainingDummy', 'study', { xp: 10 }],
  ])('%s: %s', (eventId, choiceId, expected) => {
    expect(choose(atEvent(eventId, { hp: 20 }), choiceId).character).toMatchObject(expected);
  });

  test('helping the traveller costs HP for a random upgrade, without XP', () => {
    const run = choose(atEvent('woundedTraveller', { hp: 40 }), 'help');
    expect(Object.values(run.upgrades)).toEqual([1]);
    expect(run.character).toMatchObject({ level: 1, xp: 0 });
    expect(run.character.hp).toBeLessThan(40);
    expect(info(atEvent('woundedTraveller', { hp: 4 }), 'woundedTraveller', 'help').available).toBe(false);
  });

  test('the large offering lets the player choose an upgrade without healing', () => {
    const run = choose(atEvent('bloodAltar', { hp: 20 }), 'large');
    expect(run.character.hp).toBe(10);
    expect(run.phase).toMatchObject({ type: 'upgrade', source: 'event' });
  });
});

describe('gambles', () => {
  const results = (eventId: EventId, choiceId: string, character: Partial<Character> = {}) =>
    Array.from({ length: 2000 }, (_, seed) => choose(atEvent(eventId, character, seed), choiceId));

  test.each<[EventId, string, number, number]>([
    ['gambler', 'small', 50, 6],
    ['gambler', 'big', 50, 12],
    ['trappedChest', 'force', 65, 10],
    ['cursedIdol', 'smash', 50, 6],
  ])('%s: %s succeeds %i%% of the time and costs %i HP otherwise', (eventId, choiceId, chance, loss) => {
    const runs = results(eventId, choiceId);
    const failed = runs.filter((run) => run.character.hp < 50);
    expect(failed.every((run) => run.character.hp === 50 - loss)).toBe(true);
    expect(Math.abs((1 - failed.length / runs.length) * 100 - chance)).toBeLessThan(5);
  });

  test('a failed gamble can end the run, and the choice warns about it', () => {
    expect(info(atEvent('gambler', { hp: 12 }), 'gambler', 'big')).toMatchObject({ available: true, canKill: true });
    expect(info(atEvent('gambler', { hp: 13 }), 'gambler', 'big').canKill).toBe(false);
    const phases = results('gambler', 'big', { hp: 12 }).map((run) => run.phase.type);
    expect(new Set(phases)).toEqual(new Set(['map', 'defeat']));
  });
});

describe('unavailable choices', () => {
  test('a fixed cost must leave at least 1 HP', () => {
    expect(info(atEvent('bloodAltar', { hp: 8 }), 'bloodAltar', 'small')).toMatchObject({
      available: false,
      reason: 'Not enough HP',
    });
    expect(info(atEvent('bloodAltar', { hp: 9 }), 'bloodAltar', 'small').available).toBe(true);
    expect(() => choose(atEvent('bloodAltar', { hp: 8 }), 'small')).toThrow('Not enough HP');
  });

  test('a choice cannot push max HP below 10', () => {
    expect(info(atEvent('cursedIdol', { hp: 15, maxHp: 19 }), 'cursedIdol', 'take').available).toBe(false);
  });

  test('the player can never get stuck in an event, not even the weakest character', () => {
    for (const eventId of Object.keys(EVENTS) as EventId[]) {
      const run = atEvent(eventId, { hp: 1, maxHp: 10, attack: 1 });
      expect(getEventChoices(run, eventId).some((choice) => choice.available)).toBe(true);
    }
  });

  test('some events cannot be left without choosing something', () => {
    const canLeave = (id: EventId) => EVENTS[id].choices.some((choice) => choice.id === 'leave');
    expect((Object.keys(EVENTS) as EventId[]).filter(canLeave)).toEqual(['bloodAltar', 'gambler', 'trappedChest']);
  });
});

test('descriptions show costs, rewards and chances, and which of them are good', () => {
  const run = atEvent('gambler');
  expect(info(run, 'gambler', 'small').description).toEqual([
    [{ text: '50%: gain 15 XP', tone: 'good' }],
    [{ text: '50%: lose 6 HP', tone: 'bad' }],
  ]);
  expect(info(run, 'cursedIdol', 'take').description).toEqual([
    [
      { text: '−12 max HP', tone: 'bad' },
      { text: '+3 attack damage', tone: 'good' },
    ],
  ]);
  expect(info(run, 'bloodAltar', 'leave').description).toEqual([[{ text: 'Nothing happens', tone: 'neutral' }]]);
});
