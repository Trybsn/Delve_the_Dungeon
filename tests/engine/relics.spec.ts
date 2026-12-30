import { describe, expect, test } from 'vitest';

import type { FightSetup } from './helpers';
import { createTestRun, fightOf, play, startFight } from './helpers';

import type { Character, RelicId } from '@/engine';
import { applyChoice, getActions, getEventChoices, getIntent } from '@/engine';
import { gainReward } from '@/engine/rewards';
import { gainUpgrade } from '@/engine/upgrades';

function actionsOf(setup: FightSetup) {
  const run = startFight(setup);
  return getActions(run, fightOf(run));
}
const guarding = { moveIndex: 2 };

describe('relics that change stats', () => {
  test.each<[RelicId, Partial<Character>]>([
    ['giantsBelt', { maxHp: 75, hp: 55 }],
    ['warBanner', { attack: 13 }],
    ['vampireFang', { maxHp: 25, hp: 25 }],
    ['berserkerMask', { attack: 17, block: 30 }],
    ['endlessFlask', { maxStamina: 4 }],
    ['restlessHeart', { maxStamina: 6 }],
    ['leadBoots', { block: 75, maxHp: 60, maxStamina: 2 }],
    ['demonContract', { attack: 16, maxHp: 65, hp: 45 }],
    ['aegis', { block: 100 }],
  ])('%s', (id, expected) => {
    const run = createTestRun();
    run.character.hp = 30;
    gainReward(run, id, []);
    expect(run.relics).toEqual([id]);
    expect(run.character).toMatchObject(expected);
  });

  test("Monkey's Paw takes 30% of max HP, then gives 3 upgrades that are never Risky", () => {
    for (let seed = 0; seed < 200; seed++) {
      const run = createTestRun(seed);
      const events: Parameters<typeof gainReward>[2] = [];
      gainReward(run, 'monkeysPaw', events);
      const changes = events.flatMap((event) => (event.type === 'statsChanged' ? [event.change] : []));
      expect(changes[0]).toEqual({ maxHpPercent: -30 });
      const gained = events.flatMap((event) => (event.type === 'upgradeGained' ? [event.upgradeId] : []));
      expect(gained).toHaveLength(3);
      for (const risky of ['glassEdge', 'heavyArmour', 'bloodPrice', 'bloodPact']) expect(gained).not.toContain(risky);
      expect(run.character.maxHp).toBeGreaterThanOrEqual(35);
    }
  });

  test('the block of Aegis is not lost with later upgrades', () => {
    const run = createTestRun();
    gainReward(run, 'aegis', []);
    gainUpgrade(run, 'balancedTraining', []);
    expect(run.character.block).toBe(100);
  });
});

describe('relics in fights', () => {
  test('Iron Skin takes 2 less damage from every hit, after blocking', () => {
    const relics: RelicId[] = ['ironSkin'];
    const run = startFight({ relics });
    expect(play(run, 'rest').run.character.hp).toBe(46);
    const defended = play(run, 'defend').run; // 6 × 40% = 2.4 → 3, then 1
    expect(defended.character.hp).toBe(49);
    expect(fightOf(defended).player.stored).toBe(3);
    // Never below 0, and Poison isn't a hit.
    expect(play(startFight({ relics, character: { block: 75 } }), 'defend').run.character.hp).toBe(50);
    const poisoned = startFight({ relics, enemyState: guarding, playerState: { poison: { damage: 2, turns: 2 } } });
    expect(play(poisoned, 'rest').run.character.hp).toBe(48);
  });

  test('Endless Flask restores all stamina with Rest', () => {
    const run = startFight({ relics: ['endlessFlask'], character: { maxStamina: 5 }, playerState: { stamina: 0 } });
    expect(getActions(run, fightOf(run)).rest.staminaGain).toBe(5);
    expect(fightOf(play(run, 'rest').run).player.stamina).toBe(5);
  });

  test('Phoenix Feather returns the player with 30% HP, once per run', () => {
    const run = startFight({ relics: ['phoenixFeather'], character: { hp: 3 } });
    const { run: revived, events } = play(run, 'rest');
    expect(revived).toMatchObject({ phoenixUsed: true, character: { hp: 15 } });
    expect(events).toContainEqual({ type: 'revived', hp: 15 });
    revived.character.hp = 3;
    expect(play(revived, 'rest').run.phase.type).toBe('defeat');
  });

  test('Phoenix Feather also works against Burn and in events', () => {
    const relics: RelicId[] = ['phoenixFeather'];
    const burning = startFight({
      relics,
      character: { hp: 2 },
      enemyState: guarding,
      playerState: { burn: { damage: 3, turns: 1 } },
    });
    expect(play(burning, 'rest').run.character.hp).toBe(15);

    for (let seed = 0; seed < 40; seed++) {
      const run = createTestRun(seed);
      run.relics = relics;
      run.character.hp = 5;
      run.phase = { type: 'event', eventId: 'gambler' };
      expect(getEventChoices(run, 'gambler').some(({ canKill }) => canKill)).toBe(false);
      const after = applyChoice(run, { type: 'event', choiceId: 'big' }).run;
      expect(after.phase.type).toBe('map');
      expect(after.character.hp).toBe(after.phoenixUsed ? 15 : 5);
    }
  });

  test('Runed Focus and Glass Crown add 40% and 100% to the Special only', () => {
    const playerState = { stored: 10 };
    expect(actionsOf({ relics: ['runedFocus'], playerState })).toMatchObject({
      attack: { damage: 8 },
      special: { damage: 14 },
    });
    expect(actionsOf({ relics: ['glassCrown'], playerState }).special.damage).toBe(20);
    expect(actionsOf({ relics: ['runedFocus', 'glassCrown'], playerState }).special.damage).toBe(24);
  });

  test('Glass Crown makes enemy attacks 25% stronger, also in the intent, and adds to the bonus of an Elite', () => {
    const run = startFight({ relics: ['glassCrown'] });
    expect(getIntent(run, fightOf(run)).damage).toBe(8); // 7.5
    expect(play(run, 'rest').run.character.hp).toBe(42);
    const elite = startFight({ relics: ['glassCrown'], elite: true });
    expect(getIntent(elite, fightOf(elite)).damage).toBe(9);
  });

  test("Frozen Hourglass cancels the enemy's first action, and nothing else", () => {
    const run = startFight({ relics: ['frozenHourglass'] });
    expect(getIntent(run, fightOf(run))).toMatchObject({ kind: 'frozen' });
    expect(getActions(run, fightOf(run)).defend.blocked).toBeUndefined();
    const { run: second } = play(run, 'rest');
    expect(second.character.hp).toBe(50);
    expect(fightOf(second).enemy).toMatchObject({ moveIndex: 1, frozen: false });
    expect(play(second, 'rest').run.character.hp).toBe(44);
  });

  test('a cancelled attack is an opening for Backstab', () => {
    expect(actionsOf({ classId: 'rogue', relics: ['frozenHourglass'] }).special.available).toBe(true);
  });

  test('Vampire Fang heals 35% of the damage of Attack and Special, rounded down', () => {
    const setup: FightSetup = { relics: ['vampireFang'], character: { hp: 20 }, enemyState: guarding };
    expect(play(startFight(setup), 'attack').run.character.hp).toBe(22); // 2.8
    expect(play(startFight({ ...setup, playerState: { stored: 20 } }), 'special').run.character.hp).toBe(27);
  });

  test("Executioner's Axe doubles Attack, which costs 2 stamina", () => {
    const relics: RelicId[] = ['executionersAxe'];
    expect(actionsOf({ relics }).attack).toMatchObject({ damage: 16, staminaCost: 2 });
    expect(actionsOf({ relics, playerState: { stamina: 1 } }).attack.available).toBe(false);
    expect(actionsOf({ relics, upgrades: { quickStart: 1 } }).attack.staminaCost).toBe(0);
    const paid = actionsOf({ relics, upgrades: { bloodPrice: 1 }, playerState: { stamina: 1 } });
    expect(paid.attack).toMatchObject({ available: true, staminaCost: 1, hpCost: 2 });
  });

  test('Restless Heart costs 2 HP for each Rest, but always leaves 1', () => {
    const setup: FightSetup = { relics: ['restlessHeart'], enemyState: guarding };
    expect(play(startFight(setup), 'rest').run.character.hp).toBe(48);
    for (const hp of [1, 2, 3]) {
      const run = startFight({ ...setup, character: { hp } });
      expect(getActions(run, fightOf(run)).rest.available).toBe(true);
      expect(play(run, 'rest').run.character.hp).toBe(1);
    }
  });

  test('Aegis makes Defend cost 2 stamina, and it blocks everything', () => {
    const run = startFight({ relics: ['aegis'], character: { block: 100 } });
    expect(getActions(run, fightOf(run)).defend).toMatchObject({ staminaCost: 2, blocked: 6 });
    expect(play(run, 'defend').run.character.hp).toBe(50);
  });

  test('with Demon Contract, a level-up does not heal', () => {
    const run = startFight({ relics: ['demonContract'], character: { hp: 10, xp: 10 }, enemyState: { hp: 1 } });
    expect(play(run, 'attack').run.character).toMatchObject({ level: 2, hp: 10 });
  });
});
