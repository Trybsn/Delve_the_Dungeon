import { CLASSES } from '../content/classes';
import { EVENTS } from '../content/events';
import { FLOORS } from '../content/floors';
import { RULES } from '../content/rules';

import { getPassives, healCharacter } from './character';
import { createFight, healAfterFight, playTurn } from './combat';
import { applyEventChoice } from './eventRules';
import { generateMap, getReachableChambers } from './map';
import { gainReward, rollRewards } from './rewards';
import { pickOne } from './rng';
import type { Choice, ClassId, EventId, FightState, GameEvent, RunState, StepResult } from './types';
import { gainUpgrade, rollOffer } from './upgrades';

/** Increase this when saved runs from older versions can no longer be loaded. */
export const RUN_VERSION = 1;

/** The seed comes from outside, because the engine has no randomness of its own. */
export function createRun(classId: ClassId, seed: number): RunState {
  const { hp, attack, block } = CLASSES[classId];
  const rng = { seed, position: 0 };
  return {
    version: RUN_VERSION,
    rng,
    floor: 1,
    map: generateMap(rng),
    visited: [],
    phase: { type: 'map' },
    character: { classId, hp, maxHp: hp, attack, block, maxStamina: RULES.startStamina, level: 1, xp: 0 },
    upgrades: {},
    relics: [],
    specialChanges: [],
    phoenixUsed: false,
    summary: { enemiesDefeated: 0, damageDealt: 0, turns: 0 },
  };
}

/**
 * The only way to change a run. Returns the new state and everything that happened, and leaves the
 * given state as it was. Throws an error if the choice isn't possible right now.
 */
export function applyChoice(current: RunState, choice: Choice): StepResult {
  // The run is plain JSON data. Copying it this way also works on Vue's reactive objects.
  const run = JSON.parse(JSON.stringify(current)) as RunState;
  const events: GameEvent[] = [];
  const { phase } = run;

  if (choice.type === 'enterChamber' && phase.type === 'map') {
    enterChamber(run, choice.chamberId, events);
  } else if (choice.type === 'action' && phase.type === 'fight') {
    const result = playTurn(run, phase.fight, choice.action, events);
    if (result === 'won') winFight(run, phase.fight, events);
    if (result === 'lost') loseRun(run, events);
  } else if (choice.type === 'event' && phase.type === 'event') {
    const choosesUpgrade = applyEventChoice(run, phase.eventId, choice.choiceId, events);
    if (run.character.hp === 0) loseRun(run, events);
    else if (choosesUpgrade) run.phase = { type: 'upgrade', source: 'event', options: rollOffer(run) };
    else levelUpOrReturnToMap(run, events);
  } else if (choice.type === 'upgrade' && phase.type === 'upgrade') {
    if (!phase.options.includes(choice.upgradeId)) throw new Error(`${choice.upgradeId} isn't offered`);
    gainUpgrade(run, choice.upgradeId, events);
    levelUpOrReturnToMap(run, events);
  } else if (choice.type === 'reward' && phase.type === 'reward') {
    if (!phase.options.includes(choice.rewardId)) throw new Error(`${choice.rewardId} isn't offered`);
    gainReward(run, choice.rewardId, events);
    openNextFloor(run, events);
  } else {
    throw new Error(`The choice "${choice.type}" isn't possible in the phase "${phase.type}"`);
  }
  return { run, events };
}

function enterChamber(run: RunState, chamberId: string, events: GameEvent[]): void {
  const chamber = getReachableChambers(run).find(({ id }) => id === chamberId);
  if (!chamber) throw new Error(`Chamber ${chamberId} can't be reached`);
  run.visited.push(chamber.id);

  if (chamber.type === 'event') {
    const eventId = pickOne(run.rng, Object.keys(EVENTS) as EventId[]);
    run.phase = { type: 'event', eventId };
    events.push({ type: 'eventStarted', eventId });
    return;
  }

  const floor = FLOORS[run.floor - 1];
  const enemyId = chamber.type === 'boss' ? floor.boss : pickOne(run.rng, floor.enemies);
  const elite = chamber.type === 'elite';
  run.phase = { type: 'fight', fight: createFight(run, enemyId, elite) };
  events.push({ type: 'fightStarted', enemyId, elite });
}

function winFight(run: RunState, fight: FightState, events: GameEvent[]): void {
  run.summary.enemiesDefeated += 1;
  events.push({ type: 'fightWon' });
  healAfterFight(run, events);

  if (fight.enemyId === FLOORS[run.floor - 1].boss) {
    finishFloor(run, events);
    return;
  }

  const xp = fight.elite ? RULES.eliteXp : RULES.fightXp;
  run.character.xp += xp;
  events.push({ type: 'xpGained', amount: xp });
  levelUpOrReturnToMap(run, events);
}

/** Beating a boss heals to full, and then offers its reward. */
function finishFloor(run: RunState, events: GameEvent[]): void {
  if (run.floor === FLOORS.length) {
    run.phase = { type: 'victory' };
    events.push({ type: 'victory' });
    return;
  }
  const { character } = run;
  events.push({ type: 'healed', target: 'player', amount: healCharacter(character, character.maxHp) });
  run.phase = { type: 'reward', options: rollRewards(run) };
  events.push({ type: 'rewardOffered' });
}

function openNextFloor(run: RunState, events: GameEvent[]): void {
  run.floor += 1;
  run.map = generateMap(run.rng);
  run.visited = [];
  run.phase = { type: 'map' };
  events.push({ type: 'floorReached', floor: run.floor });
}

/** Resolves one level at a time. It is called again after each chosen upgrade. */
function levelUpOrReturnToMap(run: RunState, events: GameEvent[]): void {
  const { character } = run;
  if (character.xp < RULES.xpPerLevel) {
    run.phase = { type: 'map' };
    return;
  }
  character.xp -= RULES.xpPerLevel;
  character.level += 1;
  events.push({ type: 'levelUp', level: character.level });
  const canHeal = getPassives(run).noLevelHeal === 0;
  const heal = canHeal ? Math.round((character.maxHp * RULES.levelHealPercent) / 100) : 0;
  const healed = healCharacter(character, heal);
  if (healed > 0) events.push({ type: 'healed', target: 'player', amount: healed });
  run.phase = { type: 'upgrade', source: 'level', options: rollOffer(run) };
}

function loseRun(run: RunState, events: GameEvent[]): void {
  run.phase = { type: 'defeat' };
  events.push({ type: 'defeat' });
}
