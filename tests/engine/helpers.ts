import type {
  ActionId,
  Character,
  ClassId,
  EnemyId,
  FightState,
  GameEvent,
  RelicId,
  RunState,
  SpecialChangeId,
  UpgradeId,
} from '@/engine';
import { applyChoice, createRun } from '@/engine';
import { createFight } from '@/engine/combat';

export interface FightSetup {
  classId?: ClassId;
  enemy?: EnemyId;
  elite?: boolean;
  character?: Partial<Character>;
  upgrades?: Partial<Record<UpgradeId, number>>;
  /** Only their lasting effects. Stat changes happen when a reward is gained. */
  relics?: RelicId[];
  specialChanges?: SpecialChangeId[];
  enemyState?: Partial<FightState['enemy']>;
  playerState?: Partial<FightState['player']>;
}

/**
 * A new run with a Knight whose stats never change, so that tuning the real classes doesn't break the
 * tests of other rules.
 */
export function createTestRun(seed = 1): RunState {
  const run = createRun('knight', seed);
  Object.assign(run.character, { hp: 50, maxHp: 50, attack: 8, block: 60 });
  return run;
}

/** The start of a fight, with the Knight of `createTestRun` if no class is given, and with any part of the state replaced. */
export function startFight(setup: FightSetup = {}): RunState {
  const run = setup.classId ? createRun(setup.classId, 1) : createTestRun();
  Object.assign(run.character, setup.character);
  run.upgrades = setup.upgrades ?? {};
  run.relics = setup.relics ?? [];
  run.specialChanges = setup.specialChanges ?? [];
  const fight = createFight(run, setup.enemy ?? 'slime', setup.elite ?? false);
  Object.assign(fight.enemy, setup.enemyState);
  Object.assign(fight.player, setup.playerState);
  run.phase = { type: 'fight', fight };
  return run;
}

export function fightOf(run: RunState): FightState {
  if (run.phase.type !== 'fight') throw new Error(`Expected a fight, but the phase is ${run.phase.type}`);
  return run.phase.fight;
}

/** Plays the actions in order and returns the last state with the events of the last action. */
export function play(run: RunState, ...actions: ActionId[]): { run: RunState; events: GameEvent[] } {
  let result: { run: RunState; events: GameEvent[] } = { run, events: [] };
  for (const action of actions) result = applyChoice(result.run, { type: 'action', action });
  return result;
}
