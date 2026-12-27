import { describe, expect, test } from 'vitest';

import { fightOf, play, startFight } from './helpers';

import type { GameEvent } from '@/engine';
import { getActions, getIntent } from '@/engine';

const types = (events: GameEvent[]) => events.map(({ type }) => type);

describe('player actions', () => {
  test('Attack costs 1 stamina and deals the attack value', () => {
    const { run } = play(startFight(), 'attack');
    expect(fightOf(run).enemy.hp).toBe(14);
    expect(fightOf(run).player.stamina).toBe(2);
    expect(run.character.hp).toBe(44);
  });

  test('Defend costs 1 stamina and blocks, rounding the damage taken up', () => {
    const { run, events } = play(startFight(), 'defend');
    expect(fightOf(run).player.stamina).toBe(2);
    expect(run.character.hp).toBe(48); // 6 × 30% = 1.8, rounded up to 2
    expect(events).toContainEqual({ type: 'damage', target: 'player', amount: 2, blocked: 4, source: 'enemyAttack' });
  });

  test('exact percentages are not rounded up by mistake', () => {
    // (6 + 4 Strength) × 30% must be exactly 3.
    const { run } = play(startFight({ enemyState: { strength: 4 } }), 'defend');
    expect(run.character.hp).toBe(47);
  });

  test('Rest restores 2 stamina up to the maximum and gives no protection', () => {
    const fromEmpty = play(startFight({ playerState: { stamina: 0 } }), 'rest').run;
    expect(fightOf(fromEmpty).player.stamina).toBe(2);
    expect(fromEmpty.character.hp).toBe(44);
    expect(fightOf(play(startFight({ playerState: { stamina: 2 } }), 'rest').run).player.stamina).toBe(3);
  });

  test('without stamina only Rest and free Specials can be used, and the reason is given', () => {
    const run = startFight({ playerState: { stamina: 0, stored: 5 } });
    const actions = getActions(run, fightOf(run));
    expect(actions.attack).toMatchObject({ available: false, reason: 'Not enough stamina' });
    expect(actions.defend.available).toBe(false);
    expect(actions.rest.available).toBe(true);
    expect(actions.special.available).toBe(true);
    expect(() => play(run, 'attack')).toThrow('Not enough stamina');
  });

  test('a turn does not change the state it started from', () => {
    const run = startFight();
    const before = JSON.stringify(run);
    play(run, 'attack');
    expect(JSON.stringify(run)).toBe(before);
  });
});

describe('turn order', () => {
  test('player, Burn, enemy, Poison', () => {
    const status = { damage: 1, turns: 3 };
    const run = startFight({
      playerState: { poison: status, burn: status },
      enemyState: { poison: status, burn: status },
    });
    const { events } = play(run, 'rest');
    const order = events.map((event) => (event.type === 'damage' ? `${event.source} on ${event.target}` : event.type));
    expect(order).toEqual([
      'playerActed',
      'burn on enemy',
      'burn on player',
      'enemyActed',
      'enemyAttack on player',
      'poison on enemy',
      'poison on player',
    ]);
  });

  test('a defeated enemy does not act', () => {
    const { run, events } = play(startFight({ enemyState: { hp: 6 } }), 'attack');
    expect(types(events)).not.toContain('enemyActed');
    expect(run.character.hp).toBe(50);
  });

  test('an enemy defeated by Burn does not act', () => {
    const { run } = play(startFight({ enemyState: { hp: 2, burn: { damage: 2, turns: 1 } } }), 'rest');
    expect(run.phase.type).toBe('map');
    expect(run.character.hp).toBe(50);
  });

  test('the player wins if Poison would defeat both', () => {
    const poison = { damage: 5, turns: 1 };
    const { run } = play(
      startFight({ character: { hp: 7 }, enemyState: { hp: 5, poison, moveIndex: 2 }, playerState: { poison } }),
      'rest',
    );
    expect(run.phase.type).toBe('map');
    expect(run.character.hp).toBe(7);
  });

  test('a status with 3 turns deals damage 3 times', () => {
    const run = startFight({ enemy: 'slimeKing', enemyState: { burn: { damage: 2, turns: 3 } } });
    const result = play(run, 'rest', 'rest', 'rest', 'rest').run;
    expect(fightOf(result).enemy).toMatchObject({ hp: 55 - 6, burn: null });
  });

  test('the player is defeated at 0 HP', () => {
    const { run, events } = play(startFight({ character: { hp: 6 } }), 'rest');
    expect(run.character.hp).toBe(0);
    expect(run.phase.type).toBe('defeat');
    expect(events.at(-1)).toEqual({ type: 'defeat' });
  });
});

describe('guard and Weaken', () => {
  test("enemy guard protects against the player's next action only", () => {
    const guarded = play(startFight({ enemyState: { moveIndex: 2 } }), 'attack').run; // 20 → 14, then Guard
    expect(fightOf(guarded).enemy).toMatchObject({ hp: 14, guard: 50 });
    const once = play(guarded, 'attack').run;
    expect(fightOf(once).enemy).toMatchObject({ hp: 11, guard: 0 });
    expect(fightOf(play(once, 'attack').run).enemy.hp).toBe(5);
  });

  test('guard ends even if the player does not attack', () => {
    const { run, events } = play(startFight({ enemyState: { guard: 50 } }), 'rest');
    expect(fightOf(run).enemy.guard).toBe(0);
    expect(types(events)).toContain('guardEnded');
  });

  test("Weaken lowers damage by 25% for the given number of the player's actions", () => {
    const run = startFight({ enemy: 'bat', character: { attack: 4 }, enemyState: { moveIndex: 2, maxHp: 99, hp: 99 } });
    const weakened = play(run, 'rest').run;
    expect(fightOf(weakened).player.weaken).toBe(2);
    expect(getActions(weakened, fightOf(weakened)).attack.damage).toBe(3);
    const later = play(weakened, 'rest', 'rest').run;
    expect(getActions(later, fightOf(later)).attack.damage).toBe(4);
  });
});

describe('Retaliate', () => {
  test('returns the damage blocked with Defend and empties the store', () => {
    const stored = play(startFight(), 'defend', 'defend').run;
    expect(fightOf(stored).player.stored).toBe(8);
    const { run } = play(stored, 'special');
    expect(fightOf(run).enemy.hp).toBe(12);
    expect(fightOf(run).player).toMatchObject({ stored: 0, stamina: 1 });
  });

  test('stores up to 30 and needs at least 1', () => {
    const { run } = play(startFight({ playerState: { stored: 29 } }), 'defend');
    expect(fightOf(run).player.stored).toBe(30);
    const empty = startFight();
    expect(getActions(empty, fightOf(empty)).special).toMatchObject({ available: false, reason: 'No stored damage' });
  });
});

describe('enemies', () => {
  test('the intent shows the exact damage of the next attack', () => {
    for (const enemy of ['slime', 'bat', 'goblin', 'slimeKing'] as const) {
      const run = startFight({ enemy });
      const { damage } = getIntent(fightOf(run));
      expect(play(run, 'rest').run.character.hp).toBe(50 - damage!);
    }
  });

  test('the pattern repeats', () => {
    let run = startFight({ character: { hp: 500, maxHp: 500 } });
    const names: string[] = [];
    for (let i = 0; i < 5; i++) {
      names.push(getIntent(fightOf(run)).move.name);
      run = play(run, 'rest').run;
    }
    expect(names).toEqual(['Attack', 'Attack', 'Guard', 'Attack', 'Attack']);
  });

  test('Drain Bite heals the Bat for half of the damage taken, rounded down', () => {
    const run = startFight({ enemy: 'bat', enemyState: { hp: 5 } });
    expect(fightOf(play(run, 'rest').run).enemy.hp).toBe(7); // 5 taken
    expect(fightOf(play(run, 'defend').run).enemy.hp).toBe(6); // 2 taken
  });

  test('the Goblin steals 1 stamina, but never below 0', () => {
    const run = startFight({ enemy: 'goblin', enemyState: { moveIndex: 1 }, playerState: { stamina: 1 } });
    expect(fightOf(play(run, 'attack').run).player.stamina).toBe(0);
    expect(fightOf(play(run, 'rest').run).player.stamina).toBe(2);
  });

  test('the Slime King deals 50% more damage below half HP, and the intent updates at once', () => {
    const atHalf = startFight({ enemy: 'slimeKing', enemyState: { hp: 28 } });
    expect(getIntent(fightOf(atHalf)).damage).toBe(7);
    const below = startFight({ enemy: 'slimeKing', enemyState: { hp: 27 } });
    expect(getIntent(fightOf(below)).damage).toBe(11); // 10.5 rounded up
  });

  test('Elites have 40% more HP and 25% more attack damage', () => {
    const run = startFight({ elite: true });
    expect(fightOf(run).enemy).toMatchObject({ hp: 28, maxHp: 28 });
    expect(getIntent(fightOf(run)).damage).toBe(8); // 7.5 rounded up
    expect(play(run, 'defend').run.character.hp).toBe(47); // 7.5 × 30% = 2.25 rounded up
  });
});
