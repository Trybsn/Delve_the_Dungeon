import { CLASSES } from '@/content/classes';
import { ENEMIES } from '@/content/enemies';
import { EVENTS } from '@/content/events';
import { FLOORS } from '@/content/floors';
import { RELICS } from '@/content/relics';
import { REWARDS } from '@/content/rewards';
import { SPECIAL_CHANGES } from '@/content/specialChanges';
import { UPGRADES } from '@/content/upgrades';
import type { EnemyId, RunState } from '@/engine';
import { RUN_VERSION } from '@/engine';

type Data = Record<string, unknown>;

const isData = (value: unknown): value is Data => typeof value === 'object' && value !== null && !Array.isArray(value);
const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;
const isIdOf = (content: object, value: unknown) => typeof value === 'string' && Object.hasOwn(content, value);
const areIdsOf = (content: object, value: unknown) => Array.isArray(value) && value.every((id) => isIdOf(content, id));
const hasCounts = (value: unknown, ...keys: string[]) => isData(value) && keys.every((key) => isCount(value[key]));

/** Checks everything that would break a screen or the rules. It doesn't look for cheating. */
export function isValidRun(run: unknown): run is RunState {
  return (
    isData(run) &&
    run.version === RUN_VERSION &&
    hasCounts(run.rng, 'seed', 'position') &&
    isCount(run.floor) &&
    run.floor >= 1 &&
    run.floor <= FLOORS.length &&
    isMap(run.map) &&
    Array.isArray(run.visited) &&
    isPhase(run.phase) &&
    hasCounts(run.character, 'hp', 'maxHp', 'attack', 'block', 'maxStamina', 'level', 'xp') &&
    isIdOf(CLASSES, (run.character as Data).classId) &&
    isData(run.upgrades) &&
    areIdsOf(UPGRADES, Object.keys(run.upgrades)) &&
    Object.values(run.upgrades).every(isCount) &&
    areIdsOf(RELICS, run.relics) &&
    areIdsOf(SPECIAL_CHANGES, run.specialChanges) &&
    typeof run.phoenixUsed === 'boolean' &&
    hasCounts(run.summary, 'enemiesDefeated', 'damageDealt', 'turns')
  );
}

function isMap(map: unknown): boolean {
  const isChamber = (chamber: unknown) =>
    isData(chamber) &&
    typeof chamber.id === 'string' &&
    Array.isArray(chamber.next) &&
    ['fight', 'elite', 'event', 'boss'].includes(chamber.type as string);
  return (
    Array.isArray(map) &&
    map.length > 0 &&
    map.every((row) => Array.isArray(row) && row.length > 0 && row.every(isChamber))
  );
}

/** Finished runs aren't saved, so victory and defeat aren't expected here. */
function isPhase(phase: unknown): boolean {
  if (!isData(phase)) return false;
  switch (phase.type) {
    case 'map':
      return true;
    case 'fight':
      return isFight(phase.fight);
    case 'event':
      return isIdOf(EVENTS, phase.eventId);
    case 'upgrade':
      return areIdsOf(UPGRADES, phase.options) && (phase.options as unknown[]).length > 0;
    case 'reward':
      return areIdsOf(REWARDS, phase.options) && (phase.options as unknown[]).length > 0;
    default:
      return false;
  }
}

function isFight(fight: unknown): boolean {
  return (
    isData(fight) &&
    isIdOf(ENEMIES, fight.enemyId) &&
    typeof fight.elite === 'boolean' &&
    isCount(fight.turn) &&
    hasCounts(fight.enemy, 'hp', 'maxHp', 'moveIndex', 'strength', 'guard') &&
    ((fight.enemy as Data).moveIndex as number) < ENEMIES[fight.enemyId as EnemyId].pattern.length &&
    hasCounts(fight.player, 'stamina', 'stored', 'charges', 'weaken', 'attacksMade', 'specialsMade')
  );
}
