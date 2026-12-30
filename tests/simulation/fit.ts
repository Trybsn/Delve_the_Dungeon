import type { Values } from './careful';
import { measure, playCarefully } from './careful';

import { FLOORS } from '@/content/floors';
import { RULES } from '@/content/rules';
import type { ClassId } from '@/engine';
import { nextFloat } from '@/engine/rng';

/**
 * Runs in each round. The first ones only have to give a rough idea. The last one decides, and needs many
 * runs, because a single relic is rare: with 700, the Mage won about 7 percentage points less often.
 */
const RUNS_PER_ROUND = [700, 700, 2500];
/** How much more a level-up is worth than it seems. Tried with complete runs, because it decides who wins. */
const LEVEL_UP_FACTORS = [1, 2.3];
const RUNS_PER_FACTOR = 400;
/** Pulls values that rest on few runs towards 0. */
const CAUTION = 30;
/** Small enough to keep every processor core busy until the end. */
const RUNS_PER_JOB = 50;

interface Sample {
  position: number;
  measured: Values;
  progress: number;
}

/** A few runs with the seeds from `first`, which can be played on any processor core. */
type Job = { classId: ClassId; values: Values; first: number; count: number } & (
  { type: 'explore'; explore: number } | { type: 'win' }
);
type RunJob = <T>(job: Job) => Promise<T[]>;

const seedsOf = ({ first, count }: Job) => Array.from({ length: count }, (_, i) => first + i);

/** Plays the runs of a job. Returns samples for exploring, and one entry for each won run otherwise. */
export function playJob(job: Job): unknown[] {
  const { classId, values } = job;
  if (job.type === 'explore') return seedsOf(job).flatMap((seed) => exploreRun(classId, seed, values, job.explore));
  return seedsOf(job).filter((seed) => playCarefully(classId, seed, { values }).run.phase.type === 'victory');
}

async function playAll<T>(runJob: RunJob, job: Job): Promise<T[]> {
  const jobs = Array.from({ length: Math.ceil(job.count / RUNS_PER_JOB) }, (_, i) => {
    const done = i * RUNS_PER_JOB;
    return runJob<T>({ ...job, first: job.first + done, count: Math.min(RUNS_PER_JOB, job.count - done) });
  });
  return (await Promise.all(jobs)).flat();
}

/** One run with partly random choices, and what the character was like each time the map was shown. */
function exploreRun(classId: ClassId, seed: number, values: Values, explore: number): Sample[] {
  const rng = { seed, position: 0 };
  const seen: Omit<Sample, 'progress'>[] = [];
  const { run } = playCarefully(classId, seed, {
    path: 'random',
    values,
    random: () => nextFloat(rng),
    explore,
    onMap: (now) => seen.push({ position: chambersBefore(now.floor, now.visited.length), measured: measure(now) }),
  });
  const won = run.phase.type === 'victory';
  const progress = won ? chambersBefore(FLOORS.length + 1, 3) : chambersBefore(run.floor, run.visited.length);
  return seen.map((sample) => ({ ...sample, progress }));
}

/**
 * Finds out what each stat, upgrade and reward is worth to a class: it plays many runs with partly random
 * choices, and compares how far characters got that were at the same place with different ones.
 */
export async function fitValues(classId: ClassId, runJob: RunJob): Promise<Values> {
  let values: Values = {};
  let first = 100_000;
  for (const [round, count] of RUNS_PER_ROUND.entries()) {
    const explore = round === 0 ? 1 : 0.5;
    values = regress(await playAll<Sample>(runJob, { type: 'explore', classId, values, first, count, explore }));
    first += count;
  }
  const rounded = Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, Math.round(value * 1000) / 1000]),
  );
  return { ...rounded, levelUpFactor: await findLevelUpFactor(classId, rounded, runJob) };
}

/** The regression learns how to get far. Getting far isn't the same as winning, which takes more level-ups. */
async function findLevelUpFactor(classId: ClassId, values: Values, runJob: RunJob): Promise<number> {
  const wins = await Promise.all(
    LEVEL_UP_FACTORS.map(async (levelUpFactor) => {
      const tried = { ...values, levelUpFactor };
      const job = { type: 'win', classId, values: tried, first: 200_000, count: RUNS_PER_FACTOR } as const;
      return (await playAll(runJob, job)).length;
    }),
  );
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
