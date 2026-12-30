import { expect, test } from 'vitest';

import type { RunReport } from './autoplay';
import type { CarefulOptions, PlayerKind } from './careful';
import { playCarefully, PLAYERS } from './careful';

import { CLASSES } from '@/content/classes';
import { FLOORS } from '@/content/floors';
import type { ClassId, RunState } from '@/engine';
import { nextFloat } from '@/engine/rng';

/**
 * The balance targets, in % of runs. The game should be really hard: a careful player wins about 10% of
 * the runs. This is for a game without boss rewards and Rare upgrades. Raise it slightly once they exist.
 */
const CAREFUL_WINS = { min: 6, max: 17 };
/** Floor 1 is cleared in about half of the runs, on average over the four kinds of players. */
const FLOOR_1_CLEARED = { min: 40, max: 60 };
/** Even someone who doesn't plan must have a chance on floor 1, with every class. */
const INSTINCT_CLEARS_FLOOR_1 = 25;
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

  test(`the ${name} is hard for every kind of player, and planning ahead pays off`, () => {
    const floorStarts: RunState[] = [];
    const onMap = (run: RunState) => run.visited.length === 0 && floorStarts.push(run);
    const careful = play({ onMap });
    const kinds = Object.keys(PLAYERS) as PlayerKind[];
    const cleared = Object.fromEntries(
      kinds.map((player) => [player, clearedBy(player === 'careful' ? careful : play({ player }))]),
    ) as Record<PlayerKind, number[]>;
    const wins = percentOf(careful, isWon);
    const fighterWins = percentOf(play({ path: 'fights' }), isWon);
    const floor1 = average(kinds.map((player) => cleared[player][0]));

    console.info(
      [
        `${name}: floor 1 cleared in ${floor1.toFixed(0)}% of runs on average`,
        ...kinds.map((kind) => {
          const [first, second, all] = cleared[kind].map((value) => `${value.toFixed(0)}%`);
          return `  ${kind.padEnd(8)} clears floor 1: ${first}, floor 2: ${second}, wins: ${all}`;
        }),
        `  careful, but taking every fight: wins ${fighterWins.toFixed(1)}%`,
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
    expect(floor1).toBeGreaterThanOrEqual(FLOOR_1_CLEARED.min);
    expect(floor1).toBeLessThanOrEqual(FLOOR_1_CLEARED.max);
    expect(cleared.instinct[0]).toBeGreaterThanOrEqual(INSTINCT_CLEARS_FLOOR_1);
    expect(cleared.normal[0]).toBeGreaterThan(cleared.rash[0]);
    expect(cleared.careful[0]).toBeGreaterThan(cleared.instinct[0]);
    expect(cleared.careful[0]).toBeGreaterThan(cleared.normal[0]);
    expect(fighterWins).toBeLessThan(wins);
  }, 120_000);
}
