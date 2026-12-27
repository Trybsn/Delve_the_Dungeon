import { describe, expect, test } from 'vitest';

import { nextFloat, nextInt, pickWeighted } from '@/engine/rng';

describe('random numbers', () => {
  test('continue the same way from a saved position', () => {
    const original = { seed: 123, position: 0 };
    for (let i = 0; i < 10; i++) nextFloat(original);
    const restored = { ...original };
    const expected = Array.from({ length: 20 }, () => nextFloat(original));
    expect(Array.from({ length: 20 }, () => nextFloat(restored))).toEqual(expected);
  });

  test('whole numbers include both ends of the range and are spread evenly', () => {
    const rng = { seed: 7, position: 0 };
    const counts = [0, 0, 0];
    for (let i = 0; i < 9000; i++) counts[nextInt(rng, 1, 3) - 1] += 1;
    for (const count of counts) expect(count).toBeGreaterThan(2800);
  });

  test('weights decide how often something is picked, and 0 means never', () => {
    const rng = { seed: 9, position: 0 };
    const counts = [0, 0, 0];
    for (let i = 0; i < 10000; i++) counts[pickWeighted(rng, [75, 0, 25])] += 1;
    expect(counts[1]).toBe(0);
    expect(counts[0] / 10000).toBeCloseTo(0.75, 1);
  });
});
