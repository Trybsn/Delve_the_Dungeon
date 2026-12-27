import { describe, expect, test } from 'vitest';

import type { FightSetup } from './helpers';
import { fightOf, play, startFight } from './helpers';

import { UPGRADES } from '@/content/upgrades';
import type { FightState, RunState, UpgradeId } from '@/engine';
import { createRun, getActions, getUpgradeInfo } from '@/engine';
import { canOfferUpgrade, describeUpgrade, gainRandomUpgrade, gainUpgrade, rollOffer } from '@/engine/upgrades';

const attackDamage = (setup: FightSetup) => {
  const run = startFight(setup);
  return getActions(run, fightOf(run)).attack.damage;
};
const gain = (id: UpgradeId, character: Partial<RunState['character']> = {}) => {
  const run = createRun('knight', 1);
  Object.assign(run.character, character);
  gainUpgrade(run, id, []);
  return run.character;
};

describe('stat upgrades', () => {
  test.each<[UpgradeId, Partial<RunState['character']>]>([
    ['vitality', { maxHp: 62, hp: 62 }],
    ['might', { attack: 9 }],
    ['fortify', { block: 75 }],
    ['balancedTraining', { maxHp: 56, attack: 7, block: 72 }],
    ['glassEdge', { attack: 12, maxHp: 40, hp: 40 }],
    ['heavyArmour', { block: 82, attack: 4 }],
  ])('%s', (id, expected) => {
    expect(gain(id)).toMatchObject(expected);
  });

  test('losing max HP only lowers HP that is above the new maximum', () => {
    expect(gain('glassEdge', { hp: 30 })).toMatchObject({ hp: 30, maxHp: 40 });
  });

  test('block stops at 90%, and block upgrades are then no longer offered', () => {
    expect(gain('heavyArmour', { block: 85 }).block).toBe(90);
    const run = createRun('knight', 1);
    run.character.block = 90;
    expect(canOfferUpgrade(run, 'fortify')).toBe(false);
    expect(canOfferUpgrade(run, 'heavyArmour')).toBe(false);
    expect(canOfferUpgrade(run, 'balancedTraining')).toBe(true);
  });

  test('upgrades that would push a stat below its minimum are not offered', () => {
    const run = createRun('knight', 1);
    Object.assign(run.character, { maxHp: 19, attack: 2 });
    expect(canOfferUpgrade(run, 'glassEdge')).toBe(false);
    expect(canOfferUpgrade(run, 'heavyArmour')).toBe(false);
    Object.assign(run.character, { maxHp: 20, attack: 3 });
    expect(canOfferUpgrade(run, 'glassEdge')).toBe(true);
    expect(canOfferUpgrade(run, 'heavyArmour')).toBe(true);
  });
});

describe('combat upgrades', () => {
  test('First Strike adds 6 to the first Attack only, and stacks', () => {
    expect(attackDamage({ upgrades: { firstStrike: 1 } })).toBe(12);
    expect(attackDamage({ upgrades: { firstStrike: 2 } })).toBe(18);
    expect(attackDamage({ upgrades: { firstStrike: 1 }, playerState: { attacksMade: 1 } })).toBe(6);
  });

  test('Focused Strike adds 4 to an Attack right after Rest', () => {
    const rested = play(startFight({ upgrades: { focusedStrike: 1 } }), 'rest').run;
    expect(getActions(rested, fightOf(rested)).attack.damage).toBe(10);
    const later = play(rested, 'defend').run;
    expect(getActions(later, fightOf(later)).attack.damage).toBe(6);
  });

  test('Mastery adds 20% to the Special and does not affect Attack', () => {
    const run = startFight({ upgrades: { mastery: 1 }, playerState: { stored: 10 } });
    expect(getActions(run, fightOf(run))).toMatchObject({ special: { damage: 12 }, attack: { damage: 6 } });
  });

  test('Thorns deals 4 back when defending against an attack, and can win the fight', () => {
    const run = startFight({ upgrades: { thorns: 1 } });
    expect(fightOf(play(run, 'defend').run).enemy.hp).toBe(16);
    expect(fightOf(play(run, 'rest').run).enemy.hp).toBe(20);
    const notAttacked = startFight({ upgrades: { thorns: 1 }, enemyState: { moveIndex: 2 } });
    expect(fightOf(play(notAttacked, 'defend').run).enemy.hp).toBe(20);
    const almostWon = startFight({ upgrades: { thorns: 1 }, enemyState: { hp: 4 } });
    expect(play(almostWon, 'defend').run.phase.type).toBe('map');
  });

  test('Quick Start makes the first Attack free, even without stamina', () => {
    const { run } = play(startFight({ upgrades: { quickStart: 1 }, playerState: { stamina: 0 } }), 'attack');
    expect(fightOf(run).player.stamina).toBe(0);
    expect(getActions(run, fightOf(run)).attack.available).toBe(false);
  });

  test('Deep Breath makes Rest restore 3', () => {
    const run = startFight({ upgrades: { deepBreath: 1 }, playerState: { stamina: 0 } });
    expect(fightOf(play(run, 'rest').run).player.stamina).toBe(3);
  });

  test('Adrenaline refills stamina once per fight when HP falls below 30%', () => {
    const run = startFight({ upgrades: { adrenaline: 1 }, character: { hp: 20 }, playerState: { stamina: 1 } });
    const first = play(run, 'attack').run; // 20 → 14 of 50
    expect(fightOf(first).player).toMatchObject({ stamina: 3, staminaRefillUsed: true });
    first.character.hp = 20;
    expect(fightOf(play(first, 'attack').run).player.stamina).toBe(2);
  });

  test('Adrenaline does nothing at exactly 30% HP', () => {
    const run = startFight({ upgrades: { adrenaline: 1 }, character: { hp: 21 }, playerState: { stamina: 1 } });
    expect(fightOf(play(run, 'attack').run).player.stamina).toBe(0); // 21 → 15 of 50
  });

  test('Finisher adds 30% below 30% enemy HP', () => {
    const upgrades = { finisher: 1 };
    expect(attackDamage({ upgrades, character: { attack: 10 }, enemyState: { hp: 5 } })).toBe(13);
    expect(attackDamage({ upgrades, character: { attack: 10 }, enemyState: { hp: 6 } })).toBe(10);
  });

  test('Guard Breaker halves enemy guard', () => {
    const base = { character: { attack: 8 }, enemyState: { guard: 50 } };
    expect(attackDamage(base)).toBe(4);
    expect(attackDamage({ ...base, upgrades: { guardBreaker: 1 } })).toBe(6);
  });

  test('Clear Mind shortens Weaken by 1 turn', () => {
    const enemyState: Partial<FightState['enemy']> = { moveIndex: 2 };
    const run = startFight({ enemy: 'bat', upgrades: { clearMind: 1 }, enemyState });
    expect(fightOf(play(run, 'rest').run).player.weaken).toBe(1);
  });

  test('Field Medic heals 5 after each won fight and stacks', () => {
    const run = startFight({ upgrades: { fieldMedic: 2 }, character: { hp: 20 }, enemyState: { hp: 1 } });
    expect(play(run, 'attack').run.character.hp).toBe(30);
  });

  test('fixed bonuses come before percentages, then Weaken and guard', () => {
    // (6 + 6) × 1.3 × 0.75 × 0.5 = 5.85
    const setup: FightSetup = {
      upgrades: { firstStrike: 1, finisher: 1 },
      enemyState: { hp: 5, guard: 50 },
      playerState: { weaken: 1 },
    };
    expect(attackDamage(setup)).toBe(6);
  });
});

describe('offers', () => {
  const run = createRun('knight', 3);
  const offers = Array.from({ length: 5000 }, () => rollOffer(run));

  test('contain 3 different upgrades', () => {
    for (const offer of offers) expect(new Set(offer).size).toBe(3);
  });

  test('follow the rarity chances, with the next lower rarity replacing missing ones', () => {
    // No Rare upgrades exist yet, so their 8% goes to the next lower rarity: Uncommon.
    const first = offers.map(([id]) => UPGRADES[id].rarity);
    expect(first.filter((rarity) => rarity === 'common').length / first.length).toBeCloseTo(0.65, 1);
    expect(first).not.toContain('rare');
  });

  test('leave out upgrades that reached their limit', () => {
    const limited = createRun('knight', 3);
    limited.upgrades = { quickStart: 1, finisher: 1 };
    const ids = Array.from({ length: 1000 }, () => rollOffer(limited)).flat();
    expect(ids).not.toContain('quickStart');
    expect(ids).not.toContain('finisher');
  });

  test('random upgrades are never Risky', () => {
    for (let seed = 0; seed < 1000; seed++) {
      const target = createRun('knight', seed);
      gainRandomUpgrade(target, []);
      const [id] = Object.keys(target.upgrades) as UpgradeId[];
      expect(UPGRADES[id].risky).toBeUndefined();
    }
  });
});

describe('descriptions', () => {
  test('separate good and bad changes and show the values before and after', () => {
    expect(getUpgradeInfo(createRun('knight', 1), 'heavyArmour').effects).toEqual([
      { text: '−2 attack damage', tone: 'bad', change: '6 → 4' },
      { text: '+12% block', tone: 'good', change: '70% → 82%' },
    ]);
  });

  test('exist for every upgrade, and only Risky ones have a bad part', () => {
    for (const id of Object.keys(UPGRADES) as UpgradeId[]) {
      const parts = describeUpgrade(id);
      expect(parts.length).toBeGreaterThan(0);
      expect(parts.some(({ tone }) => tone === 'bad')).toBe(UPGRADES[id].risky ?? false);
    }
  });
});
