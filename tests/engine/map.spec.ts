import { describe, expect, test } from 'vitest';

import type { Chamber, FloorMap } from '@/engine';
import { applyChoice, createRun, getReachableChambers } from '@/engine';
import { generateMap } from '@/engine/map';

const maps = Array.from({ length: 3000 }, (_, seed) => generateMap({ seed, position: 0 }));

/** The chamber types on every possible path to the boss. */
function allPaths(map: FloorMap): Chamber['type'][][] {
  const byId = new Map(map.flat().map((chamber) => [chamber.id, chamber]));
  const walk = (chamber: Chamber): Chamber['type'][][] =>
    chamber.next.length === 0
      ? [[chamber.type]]
      : chamber.next.flatMap((id) => walk(byId.get(id)!).map((path) => [chamber.type, ...path]));
  return map[0].flatMap(walk);
}

describe('map', () => {
  test('has 5 rows of 2–3 chambers, then the boss', () => {
    for (const map of maps) {
      expect(map).toHaveLength(6);
      for (const row of map.slice(0, 5)) expect([2, 3]).toContain(row.length);
      expect(map[5].map(({ type }) => type)).toEqual(['boss']);
    }
  });

  test('has only regular fights in row 1, and Elites from row 3', () => {
    for (const map of maps) {
      expect(map[0].every(({ type }) => type === 'fight')).toBe(true);
      expect(map[1].some(({ type }) => type === 'elite')).toBe(false);
    }
  });

  test('connects every chamber to the next row, and every chamber can be reached', () => {
    for (const map of maps) {
      for (let i = 0; i < 5; i++) {
        const nextIds = map[i + 1].map(({ id }) => id);
        const targets = map[i].flatMap(({ next }) => next);
        expect(map[i].every(({ next }) => next.length > 0)).toBe(true);
        expect(new Set(targets)).toEqual(new Set(nextIds));
      }
    }
  });

  test('has at least one Elite and at least one path without Elites', () => {
    for (const map of maps) {
      expect(map.flat().some(({ type }) => type === 'elite')).toBe(true);
      expect(allPaths(map).some((path) => !path.includes('elite'))).toBe(true);
    }
  });

  test('stays uneven: some paths are nearly all fights and some nearly all events', () => {
    const eventCounts = new Set(
      maps.flatMap((map) => allPaths(map).map((path) => path.filter((type) => type === 'event').length)),
    );
    expect(eventCounts).toEqual(new Set([0, 1, 2, 3, 4]));
  });

  test('can only be walked forward along the paths', () => {
    const run = createRun('knight', 5);
    expect(getReachableChambers(run)).toEqual(run.map[0]);
    expect(() => applyChoice(run, { type: 'enterChamber', chamberId: '2-1' })).toThrow();

    run.visited = ['1-1'];
    expect(getReachableChambers(run).map(({ id }) => id)).toEqual(run.map[0][0].next);
  });
});
