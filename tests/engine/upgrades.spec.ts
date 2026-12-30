import { describe, expect, test } from 'vitest';

import type { FightSetup } from './helpers';
import { createTestRun, fightOf, play, startFight } from './helpers';

import { UPGRADES } from '@/content/upgrades';
import type { FightState, RunState, UpgradeId } from '@/engine';
import { getActions, getUpgradeInfo } from '@/engine';
import { canOfferUpgrade, describeUpgrade, gainRandomUpgrade, gainUpgrade, rollOffer } from '@/engine/upgrades';

const attackDamage = (setup: FightSetup) => {
  const run = startFight(setup);
  return getActions(run, fightOf(run)).attack.damage;
};
const gain = (id: UpgradeId, character: Partial<RunState['character']> = {}) => {
  const run = createTestRun();
  Object.assign(run.character, character);
  gainUpgrade(run, id, []);
  return run.character;
};

describe('stat upgrades', () => {
  test.each<[UpgradeId, Partial<RunState['character']>]>([
    ['vitality', { maxHp: 60, hp: 60 }],
    ['might', { attack: 10 }],
    ['fortify', { block: 64, maxHp: 54 }],
    ['balancedTraining', { maxHp: 55, attack: 9, block: 62 }],
    ['glassEdge', { attack: 11, maxHp: 42, hp: 42 }],
    ['heavyArmour', { block: 68, maxHp: 58, attack: 6 }],
    ['clearMind', { maxHp: 55 }],
  ])('%s', (id, expected) => {
    expect(gain(id)).toMatchObject(expected);
  });

  test('losing max HP only lowers HP that is above the new maximum', () => {
    expect(gain('glassEdge', { hp: 30 })).toMatchObject({ hp: 30, maxHp: 42 });
  });

  test('block stops at 75%, and block upgrades are then no longer offered', () => {
    expect(gain('heavyArmour', { block: 70 }).block).toBe(75);
    const run = createTestRun();
    run.character.block = 75;
    expect(canOfferUpgrade(run, 'fortify')).toBe(false);
    expect(canOfferUpgrade(run, 'heavyArmour')).toBe(false);
    expect(canOfferUpgrade(run, 'balancedTraining')).toBe(true);
  });

  test('upgrades that would push a stat below its minimum are not offered', () => {
    const run = createTestRun();
    Object.assign(run.character, { maxHp: 17, attack: 2 });
    expect(canOfferUpgrade(run, 'glassEdge')).toBe(false);
    expect(canOfferUpgrade(run, 'heavyArmour')).toBe(false);
    Object.assign(run.character, { maxHp: 18, attack: 3 });
    expect(canOfferUpgrade(run, 'glassEdge')).toBe(true);
    expect(canOfferUpgrade(run, 'heavyArmour')).toBe(true);
  });
});

describe('combat upgrades', () => {
  test('First Strike adds 6 to the first Attack only, and stacks', () => {
    expect(attackDamage({ upgrades: { firstStrike: 1 } })).toBe(14);
    expect(attackDamage({ upgrades: { firstStrike: 2 } })).toBe(20);
    expect(attackDamage({ upgrades: { firstStrike: 1 }, playerState: { attacksMade: 1 } })).toBe(8);
  });

  test('Focused Strike adds 7 to an Attack or Special right after Rest', () => {
    const rested = play(startFight({ upgrades: { focusedStrike: 1 }, playerState: { stored: 10 } }), 'rest').run;
    expect(getActions(rested, fightOf(rested))).toMatchObject({ attack: { damage: 15 }, special: { damage: 17 } });
    const later = play(rested, 'attack').run;
    expect(getActions(later, fightOf(later))).toMatchObject({ attack: { damage: 8 }, special: { damage: 10 } });
  });

  test('Mastery adds 25% to the Special and does not affect Attack', () => {
    const run = startFight({ upgrades: { mastery: 1 }, playerState: { stored: 12 } });
    expect(getActions(run, fightOf(run))).toMatchObject({ special: { damage: 15 }, attack: { damage: 8 } });
  });

  test('Thorns deals 2 back for every enemy attack, and can win the fight', () => {
    const run = startFight({ upgrades: { thorns: 1 } });
    expect(fightOf(play(run, 'defend').run).enemy.hp).toBe(22);
    expect(fightOf(play(run, 'rest').run).enemy.hp).toBe(22);
    const notAttacked = startFight({ upgrades: { thorns: 1 }, enemyState: { moveIndex: 2 } });
    expect(fightOf(play(notAttacked, 'defend').run).enemy.hp).toBe(24);
    const almostWon = startFight({ upgrades: { thorns: 1 }, enemyState: { hp: 2 } });
    expect(play(almostWon, 'defend').run.phase.type).toBe('map');
  });

  test('Quick Start makes the first 2 Attacks free, even without stamina', () => {
    const start = startFight({ upgrades: { quickStart: 1 }, playerState: { stamina: 0 } });
    const { run } = play(start, 'attack', 'attack');
    expect(fightOf(run).player.stamina).toBe(0);
    expect(getActions(run, fightOf(run)).attack.available).toBe(false);
  });

  test('Deep Breath makes Rest restore 3 and block 30%, without storing damage for Retaliate', () => {
    const run = startFight({ upgrades: { deepBreath: 1 }, playerState: { stamina: 0 } });
    expect(getActions(run, fightOf(run)).rest).toMatchObject({ staminaGain: 3, blocked: 1 });
    const rested = play(run, 'rest').run;
    expect(fightOf(rested).player).toMatchObject({ stamina: 3, stored: 0 });
    expect(rested.character.hp).toBe(45); // 6 × 70% = 4.2 rounded up
    expect(play(rested, 'attack').run.character.hp).toBe(39);
  });

  test('Adrenaline refills stamina once per fight, when damage leaves the player below 50% HP', () => {
    const run = startFight({ upgrades: { adrenaline: 1 }, character: { hp: 28 }, playerState: { stamina: 1 } });
    const first = play(run, 'attack').run; // 28 → 22 of 50
    expect(fightOf(first).player).toMatchObject({ stamina: 3, staminaRefillUsed: true });
    expect(fightOf(play(first, 'attack').run).player.stamina).toBe(2);
  });

  test('Adrenaline also works in a fight that starts below 50% HP, but not at exactly 50%', () => {
    const upgrades = { adrenaline: 1 };
    const low = startFight({ upgrades, character: { hp: 20 }, playerState: { stamina: 1 } });
    expect(fightOf(play(low, 'attack').run).player.stamina).toBe(3);
    const exact = startFight({ upgrades, character: { hp: 31 }, playerState: { stamina: 1 } });
    expect(fightOf(play(exact, 'attack').run).player.stamina).toBe(0); // 31 → 25 of 50
  });

  test('Finisher adds 30% to Attack and Special below 50% enemy HP', () => {
    const upgrades = { finisher: 1 };
    expect(attackDamage({ upgrades, character: { attack: 10 }, enemyState: { hp: 11 } })).toBe(13);
    expect(attackDamage({ upgrades, character: { attack: 10 }, enemyState: { hp: 12 } })).toBe(10);
    const run = startFight({ upgrades, enemyState: { hp: 11 }, playerState: { stored: 10 } });
    expect(getActions(run, fightOf(run)).special.damage).toBe(13);
  });

  test('Guard Breaker turns enemy guard into extra damage, also for Backstab', () => {
    const base = { character: { attack: 8 }, enemyState: { guard: 50 } };
    expect(attackDamage(base)).toBe(4);
    expect(attackDamage({ ...base, upgrades: { guardBreaker: 1 } })).toBe(12);
    const rogue = startFight({
      classId: 'rogue',
      upgrades: { guardBreaker: 1 },
      enemyState: { guard: 50, moveIndex: 2 },
    });
    expect(getActions(rogue, fightOf(rogue)).special.damage).toBe(24); // 16 × 150%
  });

  test('Clear Mind shortens Weaken and Poison by 2 turns', () => {
    const enemyState: Partial<FightState['enemy']> = { moveIndex: 2 };
    const bat = startFight({ enemy: 'bat', upgrades: { clearMind: 1 }, enemyState });
    expect(fightOf(play(bat, 'rest').run).player.weaken).toBe(0);
    const spider = play(startFight({ enemy: 'spider', upgrades: { clearMind: 1 } }), 'rest').run;
    expect(spider.character.hp).toBe(50 - 5 - 2);
    expect(fightOf(spider).player.poison).toBeNull();
  });

  test('Field Medic heals 5 after each won fight and stacks', () => {
    const run = startFight({ upgrades: { fieldMedic: 2 }, character: { hp: 20 }, enemyState: { hp: 1 } });
    expect(play(run, 'attack').run.character.hp).toBe(30);
  });

  test('fixed bonuses come before percentages, then Weaken and guard', () => {
    // (8 + 6) × 1.3 × 0.75 × 0.5 = 6.825
    const setup: FightSetup = {
      upgrades: { firstStrike: 1, finisher: 1 },
      enemyState: { hp: 5, guard: 50 },
      playerState: { weaken: 1 },
    };
    expect(attackDamage(setup)).toBe(7);
  });
});

describe('offers', () => {
  const run = createTestRun(3);
  const offers = Array.from({ length: 5000 }, () => rollOffer(run));

  test('contain 3 different upgrades', () => {
    for (const offer of offers) expect(new Set(offer).size).toBe(3);
  });

  test('follow the rarity chances', () => {
    const first = offers.map(([id]) => UPGRADES[id].rarity);
    expect(first.filter((rarity) => rarity === 'common').length / first.length).toBeCloseTo(0.65, 1);
    expect(first.filter((rarity) => rarity === 'rare').length / first.length).toBeCloseTo(0.08, 1);
    expect(first).toContain('rare');
  });

  test('use the next lower rarity when nothing is left of the rolled one', () => {
    const without = createTestRun(3);
    for (const [id, { rarity, limit }] of Object.entries(UPGRADES)) {
      if (rarity === 'rare') without.upgrades[id as UpgradeId] = limit;
    }
    const first = Array.from({ length: 5000 }, () => UPGRADES[rollOffer(without)[0]].rarity);
    expect(first).not.toContain('rare');
    expect(first.filter((rarity) => rarity === 'uncommon').length / first.length).toBeCloseTo(0.35, 1);
  });

  test('leave out upgrades that reached their limit', () => {
    const limited = createTestRun(3);
    limited.upgrades = { quickStart: 1, finisher: 1 };
    const ids = Array.from({ length: 1000 }, () => rollOffer(limited)).flat();
    expect(ids).not.toContain('quickStart');
    expect(ids).not.toContain('finisher');
  });

  test('random upgrades are never Risky', () => {
    for (let seed = 0; seed < 1000; seed++) {
      const target = createTestRun(seed);
      gainRandomUpgrade(target, []);
      const [id] = Object.keys(target.upgrades) as UpgradeId[];
      expect(UPGRADES[id].risky).toBeUndefined();
    }
  });
});

describe('descriptions', () => {
  test('separate good and bad changes and show the values before and after', () => {
    expect(getUpgradeInfo(createTestRun(), 'heavyArmour').effects).toEqual([
      { text: '+8 max HP', tone: 'good', change: '50 → 58' },
      { text: '−2 attack damage', tone: 'bad', change: '8 → 6' },
      { text: '+8% block', tone: 'good', change: '60% → 68%' },
    ]);
  });

  test('call the Special by its name', () => {
    expect(describeUpgrade('mastery', 'rogue')[0].text).toBe('Backstab deals 25% more damage');
    expect(describeUpgrade('headStart', 'mage')[0].text).toBe('Start each fight with 1 Arcane Blast charge');
    expect(describeUpgrade('headStart', 'knight')[0].text).toBe('Start each fight with 10 damage stored for Retaliate');
  });

  test('exist for every upgrade, and only Risky ones have a bad part', () => {
    for (const id of Object.keys(UPGRADES) as UpgradeId[]) {
      for (const classId of ['knight', 'mage', 'rogue'] as const) {
        const parts = describeUpgrade(id, classId);
        expect(parts.length).toBeGreaterThan(0);
        expect(parts.some(({ tone }) => tone === 'bad')).toBe(UPGRADES[id].risky ?? false);
        // The Special is called by its name.
        for (const { text } of parts) expect(text).not.toMatch(/Special/);
      }
    }
  });
});
