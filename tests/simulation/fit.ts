import type { Values } from './careful';
import { measure, playCarefully } from './careful';

import { FLOORS } from '@/content/floors';
import { RULES } from '@/content/rules';
import type { ClassId } from '@/engine';
import { nextFloat } from '@/engine/rng';

const ROUNDS = 3;
const RUNS_PER_ROUND = 700;
/** How much more a level-up is worth than it seems. Tried with complete runs, because it decides who wins. */
const LEVEL_UP_FACTORS = [1, 2.3];
const RUNS_PER_FACTOR = 400;
/** Pulls values that rest on few runs towards 0. */
const CAUTION = 30;

interface Sample {
  position: number;
  measured: Values;
  progress: number;
}

/**
 * Finds out what each stat and upgrade is worth to a class: it plays many runs with partly random choices,
 * and compares how far characters got that were at the same place with different stats and upgrades.
 */
export function fitValues(classId: ClassId): Values {
  let values: Values = {};
  for (let round = 0; round < ROUNDS; round++) {
    const samples: Sample[] = [];
    for (let i = 0; i < RUNS_PER_ROUND; i++) {
      const seed = 100_000 + round * RUNS_PER_ROUND + i;
      const rng = { seed, position: 0 };
      const seen: Sample[] = [];
      const { run } = playCarefully(classId, seed, {
        path: 'random',
        values,
        random: () => nextFloat(rng),
        explore: round === 0 ? 1 : 0.5,
        onMap: (now) =>
          seen.push({ position: chambersBefore(now.floor, now.visited.length), measured: measure(now), progress: 0 }),
      });
      const won = run.phase.type === 'victory';
      const progress = won ? chambersBefore(FLOORS.length + 1, 3) : chambersBefore(run.floor, run.visited.length);
      samples.push(...seen.map((sample) => ({ ...sample, progress })));
    }
    values = regress(samples);
  }
  const rounded = Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, Math.round(value * 1000) / 1000]),
  );
  return { ...rounded, levelUpFactor: findLevelUpFactor(classId, rounded) };
}

/** The regression learns how to get far. Getting far isn't the same as winning, which takes more level-ups. */
function findLevelUpFactor(classId: ClassId, values: Values): number {
  const wins = LEVEL_UP_FACTORS.map((levelUpFactor) => {
    const runs = Array.from({ length: RUNS_PER_FACTOR }, (_, i) =>
      playCarefully(classId, 200_000 + i, { values: { ...values, levelUpFactor } }),
    );
    return runs.filter(({ run }) => run.phase.type === 'victory').length;
  });
  return LEVEL_UP_FACTORS[wins.indexOf(Math.max(...wins))];
}

const chambersBefore = (floor: number, visited: number) => (floor - 1) * (RULES.mapRows + 1) + visited;
const average = (list: number[]) => list.reduce((sum, value) => sum + value, 0) / list.length;

/** Ridge regression. Only characters at the same position of a run are compared with each other. */
function regress(samples: Sample[]): Values {
  const keys = [...new Set(samples.flatMap(({ measured }) => Object.keys(measured)))].sort();
  const rows: number[][] = [];
  const results: number[] = [];
  for (const position of new Set(samples.map((sample) => sample.position))) {
    const group = samples.filter((sample) => sample.position === position);
    if (group.length < 20) continue;
    const means = keys.map((key) => average(group.map(({ measured }) => measured[key] ?? 0)));
    const mean = average(group.map(({ progress }) => progress));
    for (const { measured, progress } of group) {
      rows.push(keys.map((key, i) => (measured[key] ?? 0) - means[i]));
      results.push(progress - mean);
    }
  }
  const spread = keys.map((_, i) => Math.sqrt(average(rows.map((row) => row[i] ** 2))) || 1);
  const scaled = rows.map((row) => row.map((value, i) => value / spread[i]));
  const matrix = keys.map((_, i) => [
    ...keys.map((__, j) => scaled.reduce((sum, row) => sum + row[i] * row[j], i === j ? CAUTION : 0)),
    scaled.reduce((sum, row, r) => sum + row[i] * results[r], 0),
  ]);
  const solution = solve(matrix);
  return Object.fromEntries(keys.map((key, i) => [key, solution[i] / spread[i]]));
}

/** Gauss-Jordan elimination. The last column holds the results. */
function solve(matrix: number[][]): number[] {
  const size = matrix.length;
  for (let i = 0; i < size; i++) {
    const pivot = matrix[i][i];
    matrix[i] = matrix[i].map((value) => value / pivot);
    for (let row = 0; row < size; row++) {
      const factor = matrix[row][i];
      if (row !== i) matrix[row] = matrix[row].map((value, column) => value - factor * matrix[i][column]);
    }
  }
  return matrix.map((row) => row[size]);
}
