import { describe, expect, test } from 'vitest';

import type { FightSetup } from './helpers';
import { createTestRun, fightOf, play, startFight } from './helpers';

import { getActions } from '@/engine';
import { getPassives } from '@/engine/character';
import { gainReward } from '@/engine/rewards';
import { canOfferUpgrade, gainUpgrade } from '@/engine/upgrades';

function actionsOf(setup: FightSetup) {
  const run = startFight(setup);
  return getActions(run, fightOf(run));
}

describe('Rare upgrades', () => {
  test('Endurance adds 1 max stamina, twice at most', () => {
    const run = createTestRun();
    gainUpgrade(run, 'endurance', []);
    expect(run.character.maxStamina).toBe(4);
    expect(canOfferUpgrade(run, 'endurance')).toBe(true);
    gainUpgrade(run, 'endurance', []);
    expect(run.character.maxStamina).toBe(5);
    expect(canOfferUpgrade(run, 'endurance')).toBe(false);
  });

  test('Leech heals 2 HP for each Attack that deals damage, and not for the Special', () => {
    const upgrades = { leech: 1 };
    const guarding = { moveIndex: 2 }; // the Slime doesn't attack in this turn
    const start = { character: { hp: 20 }, enemyState: guarding, playerState: { stored: 5 } };
    expect(play(startFight({ ...start, upgrades }), 'attack').run.character.hp).toBe(22);
    expect(play(startFight({ ...start, upgrades: { leech: 2 } }), 'attack').run.character.hp).toBe(24);
    expect(play(startFight({ ...start, upgrades }), 'special').run.character.hp).toBe(20);
    const harmless = { character: { hp: 20, attack: 1 }, enemyState: { ...guarding, guard: 75 } };
    expect(play(startFight({ ...harmless, upgrades }), 'attack').run.character.hp).toBe(20);
  });

  test('Last Stand adds 50% to Attack and Special below 40% HP', () => {
    const upgrades = { lastStand: 1 };
    const playerState = { stored: 10 };
    expect(actionsOf({ upgrades, playerState, character: { hp: 19 } })).toMatchObject({
      attack: { damage: 12 },
      special: { damage: 15 },
    });
    expect(actionsOf({ upgrades, playerState, character: { hp: 20 } })).toMatchObject({
      attack: { damage: 8 },
      special: { damage: 10 },
    });
  });

  test('Second Wind heals 10 HP once per fight, when HP falls below 30%', () => {
    const upgrades = { secondWind: 1 };
    const first = play(startFight({ upgrades, character: { hp: 20 } }), 'rest').run; // 20 → 14 of 50
    expect(first.character.hp).toBe(24);
    first.character.hp = 16;
    expect(play(first, 'rest').run.character.hp).toBe(10);
    const exact = startFight({ upgrades, character: { hp: 21 } }); // 21 → 15 is exactly 30%
    expect(play(exact, 'rest').run.character.hp).toBe(15);
    const alreadyLow = startFight({ upgrades, character: { hp: 14 } });
    expect(play(alreadyLow, 'rest').run.character.hp).toBe(8);
  });

  test('Second Wind does not prevent death', () => {
    const run = startFight({ upgrades: { secondWind: 1 }, character: { hp: 6, maxHp: 18 } });
    expect(play(run, 'rest').run.phase.type).toBe('defeat');
  });

  test('Head Start gives the Knight 10 stored damage and the Mage 1 charge in every fight', () => {
    const upgrades = { headStart: 1 };
    expect(fightOf(startFight({ upgrades })).player).toMatchObject({ stored: 10, charges: 0 });
    expect(fightOf(startFight({ upgrades, classId: 'mage' })).player).toMatchObject({ stored: 0, charges: 1 });
  });

  test('Head Start lets only the first Backstab of the Rogue ignore the intent', () => {
    const setup: FightSetup = { classId: 'rogue', enemy: 'spider', upgrades: { headStart: 1 } };
    expect(actionsOf(setup).special).toMatchObject({ available: true, damage: 16 });
    const { run } = play(startFight(setup), 'special');
    expect(getActions(run, fightOf(run)).special).toMatchObject({ available: false, reason: 'Enemy is attacking' });
  });

  test('Blood Price pays 2 HP for each missing stamina, for Attack and Defend', () => {
    const upgrades = { bloodPrice: 1 };
    const playerState = { stamina: 0 };
    const actions = actionsOf({ upgrades, playerState });
    expect(actions.attack).toMatchObject({ available: true, staminaCost: 0, hpCost: 2 });
    expect(actions.defend).toMatchObject({ available: true, staminaCost: 0, hpCost: 2 });
    expect(actionsOf({ upgrades }).attack).toMatchObject({ staminaCost: 1, hpCost: 0 });
    const guarding = { moveIndex: 2 };
    expect(play(startFight({ upgrades, playerState, enemyState: guarding }), 'attack').run.character.hp).toBe(48);
  });

  test('Blood Price can never cost the last HP, and does not pay for Backstab', () => {
    const upgrades = { bloodPrice: 1 };
    const playerState = { stamina: 0 };
    expect(actionsOf({ upgrades, playerState, character: { hp: 2 } }).attack).toMatchObject({
      available: false,
      reason: 'Not enough HP',
    });
    expect(actionsOf({ upgrades, playerState, character: { hp: 3 } }).attack.available).toBe(true);
    const rogue = actionsOf({ classId: 'rogue', enemy: 'cultist', upgrades, playerState });
    expect(rogue.special).toMatchObject({ available: false, reason: 'Not enough stamina' });
  });

  test('Blood Pact adds 2 max stamina and takes 25% of max HP once', () => {
    const run = createTestRun();
    gainUpgrade(run, 'bloodPact', []);
    expect(run.character).toMatchObject({ maxStamina: 5, maxHp: 38, hp: 38 }); // 37.5 is rounded
    expect(canOfferUpgrade(run, 'bloodPact')).toBe(false);
    gainUpgrade(run, 'vitality', []);
    expect(run.character.maxHp).toBe(48);
  });
});

test('lasting effects count from the moment they are gained', () => {
  const run = createTestRun();
  expect(getPassives(run)).toMatchObject({ thorns: 0, specialPercent: 0, damageReduced: 0 });
  gainUpgrade(run, 'thorns', []);
  expect(getPassives(run).thorns).toBe(2);
  gainUpgrade(run, 'thorns', []);
  expect(getPassives(run).thorns).toBe(4);
  gainReward(run, 'ironSkin', []);
  gainReward(run, 'bloodShield', []);
  expect(getPassives(run)).toMatchObject({ thorns: 4, damageReduced: 2, specialHealPercent: 25 });
});
