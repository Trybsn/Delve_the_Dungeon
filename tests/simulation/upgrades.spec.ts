import { expect, test } from 'vitest';

import { bestFightResult } from './careful';

import { CLASSES } from '@/content/classes';
import { FLOORS } from '@/content/floors';
import { UPGRADES } from '@/content/upgrades';
import type { ClassId, EnemyId, StatChange, UpgradeId } from '@/engine';
import { createRun } from '@/engine';
import { changeStats } from '@/engine/character';
import { createFight } from '@/engine/combat';
import { gainUpgrade } from '@/engine/upgrades';

/** What characters have usually gained by the start of each floor, from the report of the balance tests. */
const GAINED: Record<ClassId, StatChange[]> = {
  knight: [{}, { maxHp: 10, attack: 1, block: 4 }, { maxHp: 20, attack: 3, block: 7 }],
  mage: [{}, { maxHp: 13, attack: 1, block: 2 }, { maxHp: 28, attack: 2, block: 4 }],
  rogue: [{}, { maxHp: 4, attack: 4, block: 1 }, { maxHp: 7, attack: 9, block: 2 }],
};
const REGULAR_FIGHTS = 2;
const EXTRA_HP = 200;
/** Max HP is restored in part by level-ups, so 1 max HP is worth a bit more than 1 HP on each floor. */
const MAX_HP_VALUE = 1.25;

/** HP lost on one floor with the best possible play, in two regular fights, an Elite fight and the boss. */
function hpLost(classId: ClassId, floor: number, upgradeId?: UpgradeId): number {
  const run = createRun(classId, 1);
  changeStats(run.character, GAINED[classId][floor]);
  if (upgradeId) gainUpgrade(run, upgradeId, []);
  const { character } = run;
  const lose = (enemyId: EnemyId, hpPercent: number, elite = false) => {
    const { maxHp } = character;
    let hp = Math.round((maxHp * hpPercent) / 100);
    character.hp = hp;
    let left = bestFightResult(run, createFight(run, enemyId, elite), 50);
    if (left === null) {
      // Even the best play dies here, so more HP shows how much the whole fight costs.
      hp += EXTRA_HP;
      Object.assign(character, { hp, maxHp: maxHp + EXTRA_HP });
      left = bestFightResult(run, createFight(run, enemyId, elite), 50) ?? 0;
      character.maxHp = maxHp;
    }
    return hp - left;
  };
  const { enemies, boss } = FLOORS[floor];
  const average = (elite: boolean) =>
    enemies.reduce((sum, enemyId) => sum + lose(enemyId, 80, elite), 0) / enemies.length;
  const { stats, passives } = upgradeId ? UPGRADES[upgradeId] : {};
  const gained = (stats?.maxHp ?? 0) * MAX_HP_VALUE + (passives?.healAfterFight ?? 0) * (REGULAR_FIGHTS + 1);
  return average(false) * REGULAR_FIGHTS + average(true) + lose(boss, 100) - gained;
}

const classIds = Object.keys(CLASSES) as ClassId[];
const upgradeIds = Object.keys(UPGRADES) as UpgradeId[];

/** HP that one copy of each upgrade saves per floor, on average. There is no luck in this measurement. */
const saved = Object.fromEntries(
  classIds.map((classId) => {
    const without = FLOORS.map((_, floor) => hpLost(classId, floor));
    const values = upgradeIds.map((id) => {
      const gains = FLOORS.map((_, floor) => without[floor] - hpLost(classId, floor, id));
      return [id, gains.reduce((sum, gain) => sum + gain, 0) / gains.length];
    });
    return [classId, Object.fromEntries(values)];
  }),
) as Record<ClassId, Record<UpgradeId, number>>;

test('every upgrade is worth taking for at least one class, and none is far stronger than the others', () => {
  console.info(
    [
      `${'HP saved per floor'.padEnd(20)}${classIds.map((id) => id.padStart(8)).join('')}`,
      ...upgradeIds.map((id) => id.padEnd(20) + classIds.map((c) => saved[c][id].toFixed(1).padStart(8)).join('')),
    ].join('\n'),
  );
  for (const id of upgradeIds) {
    const strongest = Math.max(...classIds.map((classId) => saved[classId][id]));
    expect(strongest, `${id} is too weak`).toBeGreaterThanOrEqual(6);
    expect(strongest, `${id} is too strong`).toBeLessThanOrEqual(33);
  }
});

test.each(classIds)('the %s has many upgrades worth taking', (classId) => {
  expect(upgradeIds.filter((id) => saved[classId][id] >= 6).length).toBeGreaterThanOrEqual(9);
});
