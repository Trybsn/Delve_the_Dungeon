import { FLOORS } from '@/content/floors';
import type { Chamber, ChamberType, ClassId, EnemyId, RunState } from '@/engine';
import { applyChoice, createRun, getReachableChambers } from '@/engine';

/** A place in the game that the dev menu can open. */
export type Target =
  | { type: 'map' | 'event' | 'upgrade' | 'reward' | 'victory' | 'defeat' }
  | { type: 'fight'; enemyId: EnemyId; elite?: boolean };

/** The IDs of the chambers from the start to the first one of this type, or null if there is none. */
function findPath(run: RunState, type: ChamberType, path: string[] = []): string[] | null {
  for (const chamber of getReachableChambers({ ...run, visited: path }) as Chamber[]) {
    const next = [...path, chamber.id];
    if (chamber.type === type) return next;
    const found = findPath(run, type, next);
    if (found) return found;
  }
  return null;
}

/** Enters the first chamber of this type, as if the player had walked there without a fight. */
function enter(run: RunState, type: ChamberType): RunState | null {
  const path = findPath(run, type);
  if (!path) return null;
  return applyChoice({ ...run, visited: path.slice(0, -1) }, { type: 'enterChamber', chamberId: path.at(-1)! }).run;
}

/** Plays the same action until the fight is over. `change` prepares how it ends. */
function finishFight(run: RunState, action: 'attack' | 'rest', change: (run: RunState) => void): RunState {
  change(run);
  let current = run;
  while (current.phase.type === 'fight') {
    // An attack needs stamina, and the enemy may hit back before it falls.
    current = applyChoice(current, { type: 'action', action }).run;
  }
  return current;
}

const makeEnemyWeak = (run: RunState) => {
  if (run.phase.type === 'fight') run.phase.fight.enemy.hp = 1;
};

function tryTarget(run: RunState, target: Target): RunState | null {
  switch (target.type) {
    case 'map':
      return run;
    case 'event':
      return enter(run, 'event');
    case 'fight': {
      const isBoss = FLOORS[run.floor - 1].boss === target.enemyId;
      const result = enter(run, isBoss ? 'boss' : target.elite ? 'elite' : 'fight');
      return result?.phase.type === 'fight' && result.phase.fight.enemyId === target.enemyId ? result : null;
    }
    case 'upgrade': {
      const fight = enter({ ...run, character: { ...run.character, xp: 19 } }, 'fight');
      return fight && finishFight(fight, 'attack', makeEnemyWeak);
    }
    case 'reward':
    case 'victory': {
      const fight = enter(run, 'boss');
      return fight && finishFight(fight, 'attack', makeEnemyWeak);
    }
    case 'defeat': {
      const fight = enter(run, 'fight');
      return fight && finishFight(fight, 'rest', ({ character }) => (character.hp = 1));
    }
  }
}

/**
 * A new run that is already at this place. It only uses the normal rules: runs with other seeds are tried
 * until one has what is needed. The character has the values from the start of a run.
 */
export function jumpTo(classId: ClassId, floor: number, target: Target, seed: number): RunState {
  for (let i = 0; i < 1000; i++) {
    const start = { ...createRun(classId, (seed + i) >>> 0), floor };
    const run = tryTarget(start, target);
    if (run && (target.type === 'fight' || run.phase.type === target.type)) return run;
  }
  throw new Error(`No run found for ${JSON.stringify(target)} on floor ${floor}`);
}
