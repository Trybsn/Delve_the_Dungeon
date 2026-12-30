import { CHAMBER_WEIGHTS, RULES } from '../content/rules';

import { nextInt, pickWeighted } from './rng';
import type { Chamber, ChamberType, FloorMap, RngState, RunState } from './types';

/**
 * Creates a random floor. The mix of fights and events is uneven on purpose. The only guarantees are
 * at least one Elite on the floor and at least one path without Elites, so maps without them are rolled again.
 */
export function generateMap(rng: RngState): FloorMap {
  for (;;) {
    const map = rollMap(rng);
    const hasElite = map.flat().some((chamber) => chamber.type === 'elite');
    if (hasElite && hasPathWithoutElites(map)) return map;
  }
}

function rollMap(rng: RngState): FloorMap {
  const map: FloorMap = [];
  for (let row = 1; row <= RULES.mapRows; row++) {
    const count = nextInt(rng, RULES.minChambersPerRow, RULES.maxChambersPerRow);
    map.push(
      Array.from({ length: count }, (_, column) => ({
        id: `${row}-${column + 1}`,
        row,
        type: rollType(rng, row),
        next: [],
      })),
    );
  }
  map.push([{ id: 'boss', row: RULES.mapRows + 1, type: 'boss', next: [] }]);
  for (let i = 0; i < map.length - 1; i++) connectRows(rng, map[i], map[i + 1]);
  return map;
}

function rollType(rng: RngState, row: number): ChamberType {
  if (row === 1) return 'fight';
  const types = ['fight', 'event', 'elite'] as const;
  const weights = types.map((type) => (type === 'elite' && row < RULES.firstEliteRow ? 0 : CHAMBER_WEIGHTS[type]));
  return types[pickWeighted(rng, weights)];
}

/**
 * Walks along both rows from left to right, adding a path at each step. This way every chamber has a way
 * in and a way out, and paths never cross.
 */
function connectRows(rng: RngState, from: Chamber[], to: Chamber[]): void {
  let a = 0;
  let b = 0;
  from[a].next.push(to[b].id);
  while (a < from.length - 1 || b < to.length - 1) {
    const canMoveA = a < from.length - 1;
    const canMoveB = b < to.length - 1;
    const step = canMoveA && canMoveB ? nextInt(rng, 0, 2) : canMoveA ? 0 : 1;
    if (step !== 1) a += 1;
    if (step !== 0) b += 1;
    from[a].next.push(to[b].id);
  }
}

function hasPathWithoutElites(map: FloorMap): boolean {
  let open = new Set(map[0].map((chamber) => chamber.id));
  for (const row of map) {
    const passable = row.filter((chamber) => open.has(chamber.id) && chamber.type !== 'elite');
    if (passable.length === 0) return false;
    open = new Set(passable.flatMap((chamber) => chamber.next));
  }
  return true;
}

/** Chambers the player can enter now. */
export function getReachableChambers(run: RunState): Chamber[] {
  return run.phase.type === 'map' ? getNextChambers(run) : [];
}

/** Chambers that can be entered after the current one, also while it isn't finished yet. */
export function getNextChambers(run: RunState): Chamber[] {
  const currentId = run.visited.at(-1);
  if (currentId === undefined) return run.map[0];
  const chambers = run.map.flat();
  const current = chambers.find((chamber) => chamber.id === currentId);
  return chambers.filter((chamber) => current?.next.includes(chamber.id));
}
