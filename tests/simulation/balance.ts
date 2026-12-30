import { expect, test } from 'vitest';

import type { RunReport } from './autoplay';
import type { CarefulOptions, PlayerKind } from './careful';
import { playCarefully, PLAYERS } from './careful';

import { CLASSES } from '@/content/classes';
import { FLOORS } from '@/content/floors';
import type { ClassId, RunState } from '@/engine';
import { nextFloat } from '@/engine/rng';

/**
 * The balance targets, in % of runs. A really good player wins more often than they lose, at best about 65%.
 * With this few runs, a result can be off by up to 9.
 */
const CAREFUL_WINS = { min: 50, max: 75 };
/** Smart play clears floor 1 in about 80% of the runs. */
const SMART_CLEARS_FLOOR_1 = { min: 72, max: 92 };
/** Even someone who doesn't plan must have a chance on floor 1, with every class. */
const INSTINCT_CLEARS_FLOOR_1 = 35;
/** With random upgrades, rewards and event choices, even careful fighting wins less than half as often. */
const RANDOM_CHOICES_FACTOR = 0.5;
const RUNS = 240;

const isWon = ({ run }: RunReport) => run.phase.type === 'victory';
const percentOf = (reports: RunReport[], matches: (report: RunReport) => boolean) =>
  (reports.filter(matches).length / reports.length) * 100;
const average = (list: number[]) => list.reduce((sum, value) => sum + value, 0) / Math.max(list.length, 1);
const clearedBy = (reports: RunReport[]) =>
  FLOORS.map((_, i) => percentOf(reports, (report) => isWon(report) || report.run.floor > i + 1));

/** Each class has its own test file that calls this, so that they run at the same time. */
export function checkBalance(classId: ClassId): void {
  const { name } = CLASSES[classId];
  const play = (options: CarefulOptions) =>
    Array.from({ length: RUNS }, (_, seed) => {
      const rng = { seed, position: 0 };
      return playCarefully(classId, seed, { random: () => nextFloat(rng), ...options });
    });

  test(`the ${name} rewards planning ahead and good choices`, () => {
    const floorStarts: RunState[] = [];
    const onMap = (run: RunState) => run.visited.length === 0 && floorStarts.push(run);
    const careful = play({ onMap });
    const kinds = Object.keys(PLAYERS) as PlayerKind[];
    const cleared = Object.fromEntries(
      kinds.map((player) => [player, clearedBy(player === 'careful' ? careful : play({ player }))]),
    ) as Record<PlayerKind, number[]>;
    const wins = percentOf(careful, isWon);
    const fighterWins = percentOf(play({ path: 'fights' }), isWon);
    const randomWins = percentOf(play({ explore: 1 }), isWon);

    console.info(
      [
        `${name}:`,
        ...kinds.map((kind) => {
          const [first, second, all] = cleared[kind].map((value) => `${value.toFixed(0)}%`);
          return `  ${kind.padEnd(8)} clears floor 1: ${first}, floor 2: ${second}, wins: ${all}`;
        }),
        `  careful, but taking every fight: wins ${fighterWins.toFixed(0)}%`,
        `  careful, but with random choices: wins ${randomWins.toFixed(0)}%`,
        ...FLOORS.map(({ boss }, i) => {
          const fights = careful.flatMap((report) => report.fights).filter(({ floor }) => floor === i + 1);
          const turns = (isBoss: boolean) =>
            average(fights.filter(({ enemyId }) => (enemyId === boss) === isBoss).map((fight) => fight.turns));
          const starts = floorStarts.filter(({ floor }) => floor === i + 1).map(({ character }) => character);
          const stats = (['maxHp', 'attack', 'block'] as const).map((stat) => average(starts.map((c) => c[stat])));
          return (
            `  careful on floor ${i + 1}: fights ${turns(false).toFixed(1)} turns, boss ${turns(true).toFixed(1)} turns, ` +
            `starts with ${stats.map((stat) => stat.toFixed(0)).join('/')} HP/attack/block`
          );
        }),
      ].join('\n'),
    );
    expect(wins).toBeGreaterThanOrEqual(CAREFUL_WINS.min);
    expect(wins).toBeLessThanOrEqual(CAREFUL_WINS.max);
    expect(cleared.smart[0]).toBeGreaterThanOrEqual(SMART_CLEARS_FLOOR_1.min);
    expect(cleared.smart[0]).toBeLessThanOrEqual(SMART_CLEARS_FLOOR_1.max);
    expect(cleared.instinct[0]).toBeGreaterThanOrEqual(INSTINCT_CLEARS_FLOOR_1);
    expect(cleared.normal[0]).toBeGreaterThan(cleared.rash[0]);
    expect(cleared.smart[0]).toBeGreaterThan(cleared.instinct[0]);
    expect(cleared.smart[0]).toBeGreaterThan(cleared.normal[0]);
    expect(fighterWins).toBeLessThan(wins);
    expect(randomWins).toBeLessThan(wins * RANDOM_CHOICES_FACTOR);
  }, 120_000);
}
