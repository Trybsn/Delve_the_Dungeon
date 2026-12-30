import { Preferences } from '@capacitor/preferences';

import { isValidRun } from './validRun';

import { CLASSES } from '@/content/classes';
import type { ClassId, RunState } from '@/engine';

/** Everything is stored on the device: in the browser's local storage, or in the preferences of the Android app. */
const RUN_KEY = 'run';
const RESULTS_KEY = 'results';

export interface ClassResult {
  wins: number;
  /** The furthest floor and chamber that was entered. 0 if the class was never played. */
  floor: number;
  chamber: number;
}
export type Results = Record<ClassId, ClassResult>;

let lastWrite: Promise<void> = Promise.resolve();

/** Writes one after another, so that an older state never replaces a newer one. A full storage doesn't stop the game. */
function write(change: () => Promise<void>): void {
  lastWrite = lastWrite.then(change).catch((error: unknown) => console.warn('Saving failed', error));
}

/** An empty run removes the save. */
export function saveRun(run: RunState | null): void {
  const value = run && JSON.stringify(run);
  write(() => (value ? Preferences.set({ key: RUN_KEY, value }) : Preferences.remove({ key: RUN_KEY })));
}

/** `isDamaged` is true if there is a save that can't be used, also when it is from an older version. */
export async function loadRun(): Promise<{ run: RunState | null; isDamaged: boolean }> {
  try {
    const { value } = await Preferences.get({ key: RUN_KEY });
    if (value === null) return { run: null, isDamaged: false };
    const run: unknown = JSON.parse(value);
    if (isValidRun(run)) return { run, isDamaged: false };
  } catch (error) {
    console.warn('Loading the run failed', error);
  }
  return { run: null, isDamaged: true };
}

export function saveResults(results: Results): void {
  const value = JSON.stringify(results);
  write(() => Preferences.set({ key: RESULTS_KEY, value }));
}

export async function loadResults(): Promise<Results> {
  let saved: Partial<Record<string, unknown>> = {};
  try {
    const { value } = await Preferences.get({ key: RESULTS_KEY });
    saved = (value && JSON.parse(value)) || {};
  } catch (error) {
    console.warn('Loading the results failed', error);
  }
  const entries = Object.keys(CLASSES).map((id) => [id, toResult(saved[id])]);
  return Object.fromEntries(entries) as Results;
}

function toResult(saved: unknown): ClassResult {
  const { wins, floor, chamber } = (saved ?? {}) as Partial<ClassResult>;
  const isValid = [wins, floor, chamber].every((value) => Number.isInteger(value));
  return isValid ? ({ wins, floor, chamber } as ClassResult) : { wins: 0, floor: 0, chamber: 0 };
}
