import type { RngState } from './types';

/**
 * The only source of randomness in the game (Mulberry32).
 * Every number depends only on the seed and the position, so a saved run always continues the same way.
 * These functions move the position of the state they are given.
 */
export function nextFloat(rng: RngState): number {
  rng.position += 1;
  let t = (rng.seed + Math.imul(rng.position, 0x6d2b79f5)) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** A whole number from min to max, including both. */
export function nextInt(rng: RngState, min: number, max: number): number {
  return min + Math.floor(nextFloat(rng) * (max - min + 1));
}

export function pickOne<T>(rng: RngState, items: readonly T[]): T {
  if (items.length === 0) throw new Error('Cannot pick from an empty list');
  return items[nextInt(rng, 0, items.length - 1)];
}

/** Returns the index of the chosen weight. */
export function pickWeighted(rng: RngState, weights: readonly number[]): number {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let roll = nextFloat(rng) * total;
  for (let i = 0; i < weights.length; i++) {
    roll -= weights[i];
    if (roll < 0) return i;
  }
  throw new Error('Weights must add up to more than 0');
}
