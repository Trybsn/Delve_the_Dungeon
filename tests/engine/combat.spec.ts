import { describe, expect, test } from 'vitest';

import type { FightSetup } from './helpers';
import { fightOf, play, startFight } from './helpers';

import { ENEMIES } from '@/content/enemies';
import type { EnemyId, GameEvent } from '@/engine';
import { getActions, getIntent } from '@/engine';

const types = (events: GameEvent[]) => events.map(({ type }) => type);

describe('player actions', () => {
  test('Attack costs 1 stamina and deals the attack value', () => {
    const { run } = play(startFight(), 'attack');
    expect(fightOf(run).enemy.hp).toBe(16);
    expect(fightOf(run).player.stamina).toBe(2);
    expect(run.character.hp).toBe(44);
  });

  test('Defend costs 1 stamina and blocks, rounding the damage taken up', () => {
    const { run, events } = play(startFight(), 'defend');
    expect(fightOf(run).player.stamina).toBe(2);
    expect(run.character.hp).toBe(47); // 6 × 40% = 2.4, rounded up to 3
    expect(events).toContainEqual({ type: 'damage', target: 'player', amount: 3, blocked: 3, source: 'enemyAttack' });
  });

  test('exact percentages are not rounded up by mistake', () => {
    // (6 + 4 Strength) × 40% must be exactly 4.
    const { run } = play(startFight({ enemyState: { strength: 4 } }), 'defend');
    expect(run.character.hp).toBe(46);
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
    expect(fightOf(result).enemy).toMatchObject({ hp: 56 - 6, burn: null });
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
    const guarded = play(startFight({ enemyState: { moveIndex: 2 } }), 'attack').run; // 24 → 16, then Guard
    expect(fightOf(guarded).enemy).toMatchObject({ hp: 16, guard: 50 });
    const once = play(guarded, 'attack').run;
    expect(fightOf(once).enemy).toMatchObject({ hp: 12, guard: 0 });
    expect(fightOf(play(once, 'attack').run).enemy.hp).toBe(4);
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
    expect(fightOf(stored).player.stored).toBe(6);
    const { run } = play(stored, 'special');
    expect(fightOf(run).enemy.hp).toBe(24 - 6);
    expect(fightOf(run).player).toMatchObject({ stored: 0, stamina: 1 });
  });

  test('stores up to 30 and needs at least 1', () => {
    const { run } = play(startFight({ playerState: { stored: 29 } }), 'defend');
    expect(fightOf(run).player.stored).toBe(30);
    const empty = startFight();
    expect(getActions(empty, fightOf(empty)).special).toMatchObject({ available: false, reason: 'No stored damage' });
  });
});

describe('Arcane Blast', () => {
  const mage = (charges: number, setup: FightSetup = {}) =>
    startFight({ classId: 'mage', enemy: 'golem', playerState: { charges }, ...setup });

  test('each Attack adds 1 charge, up to 5', () => {
    const { run, events } = play(mage(0), 'attack');
    expect(fightOf(run).player.charges).toBe(1);
    expect(events).toContainEqual({ type: 'chargesGained', amount: 1 });
    const full = play(mage(5), 'attack');
    expect(fightOf(full.run).player.charges).toBe(5);
    expect(types(full.events)).not.toContain('chargesGained');
  });

  test('only Attacks add charges, and only for the Mage', () => {
    expect(fightOf(play(mage(1), 'defend').run).player.charges).toBe(1);
    expect(fightOf(play(mage(1), 'rest').run).player.charges).toBe(1);
    expect(fightOf(play(startFight(), 'attack').run).player.charges).toBe(0);
  });

  test('needs 3 charges, uses all of them and costs no stamina', () => {
    const tooFew = mage(2);
    expect(getActions(tooFew, fightOf(tooFew)).special).toMatchObject({ available: false, reason: 'Needs 3 charges' });
    for (const charges of [3, 4, 5]) {
      const { run } = play(mage(charges), 'special');
      expect(fightOf(run).enemy.hp).toBe(72 - 12 * charges);
      expect(fightOf(run).player).toMatchObject({ charges: 0, stamina: 3 });
    }
  });

  test('is reduced by guard and Weaken like other damage', () => {
    const run = mage(4, { enemyState: { guard: 75 }, playerState: { charges: 4, weaken: 1 } });
    expect(getActions(run, fightOf(run)).special.damage).toBe(9); // 48 × 75% × 25% = 9
  });
});

describe('Backstab', () => {
  const rogue = (setup: FightSetup = {}) => startFight({ classId: 'rogue', enemy: 'golem', ...setup });

  test('needs an enemy that is not attacking', () => {
    for (const [enemy, { pattern }] of Object.entries(ENEMIES)) {
      pattern.forEach((move, moveIndex) => {
        const run = rogue({ enemy: enemy as EnemyId, enemyState: { moveIndex } });
        const { available, reason } = getActions(run, fightOf(run)).special;
        expect(available).toBe(move.type !== 'attack');
        expect(reason).toBe(available ? undefined : 'Enemy is attacking');
      });
    }
  });

  test('deals 2 times the attack value +4, and costs 1 stamina', () => {
    const { run } = play(rogue({ enemyState: { moveIndex: 1 } }), 'special');
    expect(fightOf(run).enemy.hp).toBe(72 - 16);
    expect(fightOf(run).player.stamina).toBe(2);
    const tired = rogue({ enemyState: { moveIndex: 1 }, playerState: { stamina: 0 } });
    expect(getActions(tired, fightOf(tired)).special).toMatchObject({ available: false, reason: 'Not enough stamina' });
  });

  test('ignores guard, but not Weaken', () => {
    const guarded = rogue({ enemyState: { moveIndex: 1, guard: 75 } });
    expect(getActions(guarded, fightOf(guarded)).special.damage).toBe(16);
    expect(fightOf(play(guarded, 'special').run).enemy.guard).toBe(0);
    const weak = rogue({ enemyState: { moveIndex: 1, guard: 75 }, playerState: { weaken: 1 } });
    expect(getActions(weak, fightOf(weak)).special.damage).toBe(12); // 16 × 75%
  });
});

describe('enemies', () => {
  test('the intent shows the exact damage of every attack', () => {
    for (const [enemy, { pattern }] of Object.entries(ENEMIES)) {
      pattern.forEach((move, moveIndex) => {
        if (move.type !== 'attack') return;
        const run = startFight({ enemy: enemy as EnemyId, enemyState: { moveIndex } });
        const { damage } = getIntent(run, fightOf(run));
        const hit = play(run, 'rest').events.find((event) => event.type === 'damage' && event.source === 'enemyAttack');
        expect(hit).toMatchObject({ amount: damage });
      });
    }
  });

  test('only the Spider never gives the Rogue an opening for Backstab', () => {
    const onlyAttack = Object.values(ENEMIES).filter(({ pattern }) => pattern.every(({ type }) => type === 'attack'));
    expect(onlyAttack).toEqual([ENEMIES.spider]);
  });

  test("the Spider's Venom Bite poisons for 2 damage, 3 times", () => {
    const { run, events } = play(startFight({ enemy: 'spider' }), 'rest');
    expect(events).toContainEqual({ type: 'statusApplied', target: 'player', status: 'poison', damage: 2, turns: 3 });
    expect(run.character.hp).toBe(50 - 5 - 2);
    const later = play(run, 'rest', 'rest').run; // Pounce, then Leg Stab
    expect(later.character.hp).toBe(43 - 9 - 2 - 6 - 2);
    expect(fightOf(later).player.poison).toBeNull();
  });

  test("the Dragon's Ember Breath burns before its next move, and cannot be blocked", () => {
    const start = startFight({ enemy: 'dragon', enemyState: { moveIndex: 1 } });
    const breath = play(start, 'defend').run;
    expect(breath.character.hp).toBe(48); // 5 × 40% = 2
    expect(fightOf(breath).player.burn).toEqual({ damage: 3, turns: 3 });
    const { run, events } = play(breath, 'defend');
    expect(run.character.hp).toBe(45);
    expect(types(events).indexOf('damage')).toBeLessThan(types(events).indexOf('enemyActed'));
  });

  test("the Cultist's Strength raises all its later attacks, and stacks", () => {
    const start = startFight({ enemy: 'cultist' });
    const once = play(start, 'rest').run;
    expect(getIntent(once, fightOf(once)).damage).toBe(10);
    const twice = play(once, 'rest', 'rest', 'rest').run;
    expect(getIntent(twice, fightOf(twice)).damage).toBe(13);
  });

  test('the Necromancer heals 6, but not above its max HP', () => {
    const heal = (hp: number) =>
      fightOf(play(startFight({ enemy: 'necromancer', enemyState: { hp, moveIndex: 2 } }), 'rest').run).enemy.hp;
    expect(heal(50)).toBe(56);
    expect(heal(91)).toBe(94);
  });

  test("the Necromancer's Dark Pact makes a long fight more dangerous", () => {
    const start = startFight({ enemy: 'necromancer', enemyState: { moveIndex: 4 } });
    const later = play(start, 'rest', 'rest').run; // Dark Pact, then Curse
    expect(getIntent(later, fightOf(later)).damage).toBe(16 + 3);
  });

  test('the Wraith drains 2 stamina, and the Golem charges up without doing anything else', () => {
    expect(fightOf(play(startFight({ enemy: 'wraith' }), 'attack').run).player.stamina).toBe(0);
    const charged = play(startFight({ enemy: 'golem', enemyState: { moveIndex: 1 } }), 'rest').run;
    expect(charged.character.hp).toBe(50);
    expect(getIntent(charged, fightOf(charged)).damage).toBe(29);
  });

  test('the pattern repeats', () => {
    let run = startFight({ character: { hp: 500, maxHp: 500 } });
    const names: string[] = [];
    for (let i = 0; i < 5; i++) {
      names.push(getIntent(run, fightOf(run)).move.name);
      run = play(run, 'rest').run;
    }
    expect(names).toEqual(['Slam', 'Slam', 'Guard', 'Slam', 'Slam']);
  });

  test('Drain Bite heals the Bat for half of the damage taken, rounded down', () => {
    const run = startFight({ enemy: 'bat', enemyState: { hp: 5 } });
    expect(fightOf(play(run, 'rest').run).enemy.hp).toBe(7); // 5 taken
    expect(fightOf(play(run, 'defend').run).enemy.hp).toBe(6); // 2 taken
  });

  test('the Goblin steals 1 stamina, but never below 0', () => {
    const run = startFight({ enemy: 'goblin', enemyState: { moveIndex: 2 }, playerState: { stamina: 1 } });
    expect(fightOf(play(run, 'attack').run).player.stamina).toBe(0);
    expect(fightOf(play(run, 'rest').run).player.stamina).toBe(2);
  });

  test('the Slime King deals 50% more damage below half HP, and the intent updates at once', () => {
    const atHalf = startFight({ enemy: 'slimeKing', enemyState: { hp: 28 } });
    expect(getIntent(atHalf, fightOf(atHalf)).damage).toBe(7);
    const below = startFight({ enemy: 'slimeKing', enemyState: { hp: 27 } });
    expect(getIntent(below, fightOf(below)).damage).toBe(11); // 10.5 rounded up
  });

  test('Elites have 40% more HP and 25% more attack damage', () => {
    const run = startFight({ elite: true });
    expect(fightOf(run).enemy).toMatchObject({ hp: 34, maxHp: 34 }); // 33.6 rounded to the nearest number
    expect(getIntent(run, fightOf(run)).damage).toBe(8); // 7.5 rounded up
    expect(play(run, 'defend').run.character.hp).toBe(47); // 7.5 × 40% = 3
  });
});
