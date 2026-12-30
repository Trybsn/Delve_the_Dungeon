import { describe, expect, test } from 'vitest';

import type { FightSetup } from './helpers';
import { fightOf, play, startFight } from './helpers';

import { getActions, getDefendPercent, getIntent, getStoredLimit } from '@/engine';

function specialOf(setup: FightSetup) {
  const run = startFight(setup);
  return getActions(run, fightOf(run)).special;
}
/** The Slime guards in this turn, so that the player takes no damage. */
const guarding = { moveIndex: 2 };

describe('Retaliate', () => {
  test('Blood Shield heals for 25% of the damage dealt', () => {
    const setup: FightSetup = { specialChanges: ['bloodShield'], character: { hp: 20 }, enemyState: guarding };
    expect(play(startFight({ ...setup, playerState: { stored: 14 } }), 'special').run.character.hp).toBe(23);
    // Only the HP the enemy really loses counts.
    const almostDead = startFight({ ...setup, enemyState: { hp: 8 }, playerState: { stored: 30 } });
    expect(play(almostDead, 'special').run.character.hp).toBe(22);
  });

  test('Grudge stores up to 60, and Retaliate keeps half', () => {
    const setup: FightSetup = { specialChanges: ['grudge'], enemy: 'golem', enemyState: { moveIndex: 1 } };
    const run = startFight({ ...setup, playerState: { stored: 41 } });
    expect(getStoredLimit(run)).toBe(60);
    const { run: after } = play(run, 'special');
    expect(fightOf(after)).toMatchObject({ enemy: { hp: 72 - 41 }, player: { stored: 20 } });
    const almostFull = startFight({ ...setup, enemyState: { moveIndex: 2 }, playerState: { stored: 55 } });
    expect(fightOf(play(almostFull, 'defend').run).player.stored).toBe(60);
  });

  test('Bulwark also blocks the attack of that turn, without storing the damage', () => {
    const run = startFight({ specialChanges: ['bulwark'], playerState: { stored: 5 } });
    expect(getActions(run, fightOf(run)).special.blocked).toBe(3); // 6 × 40% = 2.4 rounded up
    const { run: after } = play(run, 'special');
    expect(after.character.hp).toBe(47);
    expect(fightOf(after).player.stored).toBe(0);
  });

  test('Martyr stores the damage taken from attacks too, and Defend blocks 15 percentage points less', () => {
    const run = startFight({ specialChanges: ['martyr'] });
    expect(getDefendPercent(run)).toBe(45);
    expect(fightOf(play(run, 'rest').run).player.stored).toBe(6);
    const { run: defended } = play(run, 'defend');
    expect(defended.character.hp).toBe(46); // 6 × 55% = 3.3 rounded up
    expect(fightOf(defended).player.stored).toBe(6); // 2 blocked and 4 taken
    const poisoned = startFight({
      specialChanges: ['martyr'],
      enemyState: guarding,
      playerState: { poison: { damage: 2, turns: 2 } },
    });
    expect(fightOf(play(poisoned, 'rest').run).player.stored).toBe(0);
  });
});

describe('Arcane Blast', () => {
  const mage = { classId: 'mage', enemy: 'golem', enemyState: { moveIndex: 1 } } as const;

  test('Residual Mana leaves 2 charges behind', () => {
    const run = startFight({ ...mage, specialChanges: ['residualMana'], playerState: { charges: 4 } });
    expect(fightOf(play(run, 'special').run).player.charges).toBe(2);
  });

  test('Frozen Blast cancels the action of that turn, with any number of charges', () => {
    const attacking = { ...mage, specialChanges: ['frozenBlast' as const], enemyState: { moveIndex: 0 } };
    for (const charges of [3, 4, 5]) {
      const { run } = play(startFight({ ...attacking, playerState: { charges } }), 'special');
      expect(run.character.hp).toBe(28);
      // It is skipped, and the enemy continues with the next move.
      expect(fightOf(run).enemy).toMatchObject({ moveIndex: 1, frozen: false });
    }
  });

  test('Focus adds 2 charges with Rest, up to the maximum', () => {
    const run = startFight({ ...mage, specialChanges: ['focus'], playerState: { charges: 2 } });
    const rested = play(run, 'rest').run;
    expect(fightOf(rested).player.charges).toBe(4);
    rested.character.hp = 25;
    fightOf(rested).enemy.moveIndex = 1;
    expect(fightOf(play(rested, 'rest').run).player.charges).toBe(5);
  });

  test('Blood Magic pays 5 HP for each missing charge, which then counts as one', () => {
    const setup: FightSetup = { ...mage, specialChanges: ['bloodMagic'] };
    expect(specialOf({ ...setup, playerState: { charges: 1 } })).toMatchObject({
      available: true,
      hpCost: 10,
      damage: 36,
    });
    expect(specialOf({ ...setup, playerState: { charges: 4 } })).toMatchObject({ hpCost: 0, damage: 48 });
    expect(specialOf({ ...setup, character: { hp: 15 } })).toMatchObject({
      available: false,
      reason: 'Not enough HP',
    });
    const { run } = play(startFight({ ...setup, playerState: { charges: 1 } }), 'special');
    expect(run.character.hp).toBe(18);
    expect(fightOf(run)).toMatchObject({ enemy: { hp: 36 }, player: { charges: 0 } });
  });
});

describe('Backstab', () => {
  /** The Cultist starts with a Ritual, which is an opening. */
  const rogue = { classId: 'rogue', enemy: 'cultist' } as const;

  test('Shadow Step restores 1 stamina instead of costing 1', () => {
    const run = startFight({ ...rogue, specialChanges: ['shadowStep'], playerState: { stamina: 0 } });
    expect(getActions(run, fightOf(run)).special).toMatchObject({ available: true, staminaCost: 0, staminaGain: 1 });
    expect(fightOf(play(run, 'special').run).player.stamina).toBe(1);
  });

  test('Poisoned Blade applies Poison with 6 damage for 3 turns', () => {
    const { run } = play(startFight({ ...rogue, specialChanges: ['poisonedBlade'] }), 'special');
    expect(fightOf(run).enemy).toMatchObject({ hp: 40 - 16 - 6, poison: { damage: 6, turns: 2 } });
    expect(fightOf(play(run, 'rest', 'rest').run).enemy).toMatchObject({ hp: 40 - 16 - 18, poison: null });
  });

  test('Exposed Weakness adds 150% to the next Attack, even after other actions', () => {
    const { run } = play(startFight({ ...rogue, specialChanges: ['exposedWeakness'] }), 'special', 'rest');
    expect(fightOf(run).enemy.exposed).toBe(true);
    expect(getActions(run, fightOf(run)).attack.damage).toBe(15);
    run.character.hp = 40;
    const { run: after } = play(run, 'attack');
    expect(fightOf(after).enemy).toMatchObject({ hp: 40 - 16 - 15, exposed: false });
    expect(getActions(after, fightOf(after)).attack.damage).toBe(6);
  });

  test('Opportunist also works against attacks, but weaker and with 25% more damage in return', () => {
    const setup: FightSetup = { classId: 'rogue', enemy: 'golem', specialChanges: ['opportunist'] };
    const run = startFight(setup);
    expect(getActions(run, fightOf(run)).special).toMatchObject({ available: true, damage: 9 });
    const { run: after } = play(run, 'special');
    expect(after.character.hp).toBe(44 - 14); // 11 × 125% = 13.75 rounded up
    // Only that turn is stronger.
    fightOf(after).enemy.moveIndex = 0;
    expect(getIntent(after, fightOf(after)).damage).toBe(11);
    // An opening still gives the full Backstab.
    expect(specialOf({ ...setup, enemyState: { moveIndex: 1 } }).damage).toBe(16);
  });
});
