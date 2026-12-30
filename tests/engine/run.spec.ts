import { describe, expect, test } from 'vitest';

import { fightOf, play, startFight } from './helpers';

import { FLOORS } from '@/content/floors';
import { applyChoice, createRun, getReachableChambers } from '@/engine';

const lastHit = { enemyState: { hp: 1 } };

describe('XP and levels', () => {
  test('a regular enemy gives 10 XP and an Elite gives 20', () => {
    expect(play(startFight(lastHit), 'attack').run).toMatchObject({ phase: { type: 'map' }, character: { xp: 10 } });
    expect(play(startFight({ ...lastHit, elite: true }), 'attack').run.character).toMatchObject({ level: 2, xp: 0 });
  });

  test('a level-up heals 30% of max HP, keeps leftover XP and offers 3 upgrades', () => {
    const { run } = play(startFight({ ...lastHit, character: { hp: 10, xp: 15 } }), 'attack');
    expect(run.character).toMatchObject({ hp: 25, level: 2, xp: 5 });
    if (run.phase.type !== 'upgrade') throw new Error('Expected an upgrade offer');
    expect(run.phase.options).toHaveLength(3);

    const [upgradeId] = run.phase.options;
    const next = applyChoice(run, { type: 'upgrade', upgradeId }).run;
    expect(next.upgrades[upgradeId]).toBe(1);
    expect(next.phase.type).toBe('map');
  });

  test('a level-up does not heal above max HP', () => {
    const { run } = play(startFight({ ...lastHit, character: { hp: 45, xp: 15 } }), 'attack');
    expect(run.character.hp).toBe(50);
  });

  test('several levels are resolved one after another', () => {
    const { run } = play(startFight({ ...lastHit, elite: true, character: { xp: 25 } }), 'attack');
    expect(run.character).toMatchObject({ level: 2, xp: 25 });
    if (run.phase.type !== 'upgrade') throw new Error('Expected an upgrade offer');
    const next = applyChoice(run, { type: 'upgrade', upgradeId: run.phase.options[0] }).run;
    expect(next.character).toMatchObject({ level: 3, xp: 5 });
    expect(next.phase.type).toBe('upgrade');
  });

  test('only offered upgrades can be chosen', () => {
    const { run } = play(startFight({ ...lastHit, elite: true }), 'attack');
    run.phase = { type: 'upgrade', source: 'level', options: ['might', 'vitality', 'thorns'] };
    expect(() => applyChoice(run, { type: 'upgrade', upgradeId: 'mastery' })).toThrow();
  });
});

describe('a run', () => {
  test.each([
    [1, 'slimeKing'],
    [2, 'necromancer'],
  ] as const)('beating the boss of floor %i heals to full, and its reward opens the next floor', (floor, enemy) => {
    const before = startFight({ ...lastHit, enemy, character: { hp: 10, xp: 15 } });
    before.floor = floor;
    before.visited = ['1-1', 'boss'];
    const won = play(before, 'attack').run;
    if (won.phase.type !== 'reward') throw new Error('Expected a reward');
    won.phase.options = ['ironSkin', 'warBanner'];
    const { run, events } = applyChoice(won, { type: 'reward', rewardId: 'ironSkin' });
    expect(run).toMatchObject({ floor: floor + 1, visited: [], phase: { type: 'map' } });
    expect(run.character).toMatchObject({ hp: 50, xp: 15, level: 1 }); // bosses give no XP
    expect(run.map).not.toEqual(before.map);
    expect(getReachableChambers(run)).toEqual(run.map[0]);
    expect(events.at(-1)).toEqual({ type: 'floorReached', floor: floor + 1 });
  });

  test('beating the Dragon wins the run', () => {
    const before = startFight({ ...lastHit, enemy: 'dragon' });
    before.floor = 3;
    const { run, events } = play(before, 'attack');
    expect(run).toMatchObject({ floor: 3, phase: { type: 'victory' }, character: { xp: 0 } });
    expect(events.at(-1)).toEqual({ type: 'victory' });
  });

  test('each floor has its own enemies and boss', () => {
    for (const [index, { enemies, boss }] of FLOORS.entries()) {
      const met = new Set<string>();
      for (let seed = 0; seed < 60; seed++) {
        const run = createRun('knight', seed);
        run.floor = index + 1;
        met.add(fightOf(applyChoice(run, { type: 'enterChamber', chamberId: '1-1' }).run).enemyId);
        run.visited = [run.map[4][0].id];
        expect(fightOf(applyChoice(run, { type: 'enterChamber', chamberId: 'boss' }).run).enemyId).toBe(boss);
      }
      expect(met).toEqual(new Set(enemies));
    }
  });

  test.each([
    ['knight', { hp: 48, attack: 8, block: 65 }],
    ['mage', { hp: 28, attack: 12, block: 40 }],
    ['rogue', { hp: 44, attack: 6, block: 50 }],
  ] as const)('the %s starts with its own stats', (classId, stats) => {
    expect(createRun(classId, 1).character).toMatchObject({ classId, maxHp: stats.hp, maxStamina: 3, ...stats });
  });

  test('stored damage, charges, stamina and guard start again in every fight, but HP carries over', () => {
    const start = createRun('knight', 1);
    start.character.hp = 30;
    const { run } = applyChoice(start, { type: 'enterChamber', chamberId: '1-1' });
    expect(fightOf(run).player).toMatchObject({ stamina: 3, stored: 0, charges: 0, attacksMade: 0 });
    expect(run.character.hp).toBe(30);
  });

  test('a choice from another phase is refused', () => {
    expect(() => applyChoice(createRun('knight', 1), { type: 'action', action: 'attack' })).toThrow();
    expect(() => applyChoice(startFight(), { type: 'enterChamber', chamberId: '1-1' })).toThrow();
  });

  test('the summary counts enemies, damage and turns', () => {
    const { run } = play(startFight({ enemyState: { hp: 10 } }), 'attack', 'attack');
    expect(run.summary).toEqual({ enemiesDefeated: 1, damageDealt: 10, turns: 2 });
  });
});
