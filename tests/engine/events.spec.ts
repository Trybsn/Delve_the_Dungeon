import { describe, expect, test } from 'vitest';

import { EVENTS } from '@/content/events';
import type { Character, EventId, RunState } from '@/engine';
import { applyChoice, createRun, getEventChoices } from '@/engine';

function atEvent(eventId: EventId, character: Partial<Character> = {}, seed = 1): RunState {
  const run = createRun('knight', seed);
  Object.assign(run.character, character);
  run.phase = { type: 'event', eventId };
  return run;
}
const choose = (run: RunState, choiceId: string) => applyChoice(run, { type: 'event', choiceId }).run;
const info = (run: RunState, eventId: EventId, id: string) =>
  getEventChoices(run, eventId).find((choice) => choice.id === id)!;

describe('certain choices', () => {
  test.each<[EventId, string, Partial<Character>]>([
    ['healingFountain', 'drink', { hp: 40 }],
    ['healingFountain', 'bathe', { hp: 25, maxHp: 55 }],
    ['bloodAltar', 'small', { hp: 12, attack: 8 }],
    ['bloodAltar', 'leave', { hp: 20, attack: 6 }],
    ['trappedChest', 'disarm', { hp: 21, maxHp: 56 }],
    ['woundedTraveller', 'supplies', { hp: 35 }],
    ['woundedTraveller', 'help', { hp: 50, level: 2, xp: 0 }], // the level-up heals
    ['cursedIdol', 'take', { hp: 20, maxHp: 40, attack: 10 }],
    ['trainingDummy', 'strikes', { attack: 7 }],
    ['trainingDummy', 'guarding', { block: 74 }],
    ['trainingDummy', 'study', { xp: 10 }],
  ])('%s: %s', (eventId, choiceId, expected) => {
    expect(choose(atEvent(eventId, { hp: 20 }), choiceId).character).toMatchObject(expected);
  });

  test('the large offering lets the player choose an upgrade without healing', () => {
    const run = choose(atEvent('bloodAltar', { hp: 20 }), 'large');
    expect(run.character.hp).toBe(4);
    expect(run.phase).toMatchObject({ type: 'upgrade', source: 'event' });
  });
});

describe('gambles', () => {
  const results = (eventId: EventId, choiceId: string, character: Partial<Character> = {}) =>
    Array.from({ length: 2000 }, (_, seed) => choose(atEvent(eventId, character, seed), choiceId));

  test.each<[EventId, string, number, number]>([
    ['gambler', 'small', 50, 8],
    ['gambler', 'big', 50, 20],
    ['trappedChest', 'force', 60, 12],
    ['cursedIdol', 'smash', 50, 10],
  ])('%s: %s succeeds %i%% of the time and costs %i HP otherwise', (eventId, choiceId, chance, loss) => {
    const runs = results(eventId, choiceId);
    const failed = runs.filter((run) => run.character.hp < 50);
    expect(failed.every((run) => run.character.hp === 50 - loss)).toBe(true);
    expect(Math.abs((1 - failed.length / runs.length) * 100 - chance)).toBeLessThan(5);
  });

  test('a failed gamble can end the run, and the choice warns about it', () => {
    expect(info(atEvent('gambler', { hp: 20 }), 'gambler', 'big')).toMatchObject({ available: true, canKill: true });
    expect(info(atEvent('gambler', { hp: 21 }), 'gambler', 'big').canKill).toBe(false);
    const phases = results('gambler', 'big', { hp: 20 }).map((run) => run.phase.type);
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

  test('every event always has a choice that can be taken', () => {
    for (const eventId of Object.keys(EVENTS) as EventId[]) {
      const run = atEvent(eventId, { hp: 1, maxHp: 10, attack: 1 });
      expect(getEventChoices(run, eventId).some((choice) => choice.available && !choice.canKill)).toBe(true);
    }
  });
});

test('descriptions show costs, rewards and chances', () => {
  const run = atEvent('gambler');
  expect(info(run, 'gambler', 'small').description).toEqual(['50%: gain 15 XP', '50%: lose 8 HP']);
  expect(info(run, 'bloodAltar', 'small').description).toEqual(['Lose 8 HP, +2 attack value']);
  expect(info(run, 'bloodAltar', 'leave').description).toEqual(['Nothing happens']);
});
