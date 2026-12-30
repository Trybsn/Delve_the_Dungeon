import type { RunReport } from './autoplay';
import { playToEnd } from './autoplay';
import { VALUES } from './careful-values';

import { CLASSES } from '@/content/classes';
import { ENEMIES } from '@/content/enemies';
import { EVENTS } from '@/content/events';
import { FLOORS } from '@/content/floors';
import { RULES } from '@/content/rules';
import { UPGRADES } from '@/content/upgrades';
import type {
  ActionId,
  Chamber,
  ChamberType,
  Choice,
  ClassId,
  EventEffect,
  EventId,
  FightState,
  GameEvent,
  RunState,
  RewardId,
  UpgradeId,
} from '@/engine';
import { createRun, getActions, getIntent, getEventChoices, getReachableChambers } from '@/engine';
import { canChangeStats, changeStats, getPassives, healCharacter } from '@/engine/character';
import { createFight, playTurn } from '@/engine/combat';
import { gainReward, getMissingSpecialChanges } from '@/engine/rewards';
import { rollOffer } from '@/engine/upgrades';

/**
 * An automatic player that stands for a careful person: it thinks a few turns ahead in fights, picks what
 * helps its class most, and weighs HP against XP on the map. The balance targets are set for this player.
 */

/** What each measurement of a character is worth, in chambers reached. Fitted by `npm run balance:fit`. */
export type Values = Record<string, number>;

/** How to choose a path: by weighing HP against XP, by always fighting, or at random (for fitting). */
export type PathStyle = 'weigh' | 'fights' | 'random';

/**
 * Five kinds of people. The careful one plans well ahead, the smart one a little less, and the rash one also
 * makes a random move in 1 of 10 turns. All of them choose upgrades and paths equally well.
 */
export const PLAYERS = {
  /** Doesn't plan at all, see `actByInstinct`. */
  instinct: { turnsAhead: 0, mistakesPercent: 0 },
  rash: { turnsAhead: 2, mistakesPercent: 10 },
  normal: { turnsAhead: 2, mistakesPercent: 0 },
  smart: { turnsAhead: 3, mistakesPercent: 0 },
  careful: { turnsAhead: 4, mistakesPercent: 0 },
};
export type PlayerKind = keyof typeof PLAYERS;

/** The planned result of a possible fight is a bit too good for a person, who makes mistakes. */
const MISTAKES_PERCENT = 3;

/**
 * After this many turns, the player stops planning and acts by instinct. With Aegis, it would otherwise block
 * forever, because every plan of a few turns looks better with one more Defend.
 */
const PATIENCE = 40;

// --- Fights ---

const copyRun = (run: RunState): RunState => ({
  ...run,
  character: { ...run.character },
  summary: { ...run.summary },
});
const copyFight = (fight: FightState): FightState => ({
  ...fight,
  enemy: { ...fight.enemy },
  player: { ...fight.player },
});

interface Position {
  run: RunState;
  fight: FightState;
}

/** Every action that is possible now, with the position after it. */
function* nextPositions({ run, fight }: Position) {
  const actions = getActions(run, fight);
  for (const action of ['special', 'attack', 'defend', 'rest'] as const) {
    if (!actions[action].available) continue;
    const next = { run: copyRun(run), fight: copyFight(fight) };
    const events: GameEvent[] = [];
    yield { action, result: playTurn(next.run, next.fight, action, events), next };
  }
}

/** Roughly how much HP the player would have left at the end of the fight. */
function judgePosition({ run, fight }: Position): number {
  const { character } = run;
  const { enemy, player } = fight;
  const { special } = CLASSES[character.classId];
  const { pattern } = ENEMIES[fight.enemyId];
  const total = (effect?: { damage: number; turns: number } | null) => (effect ? effect.damage * effect.turns : 0);

  const enemyDamage = pattern.reduce(
    (sum, move) =>
      move.type === 'attack' ? sum + move.damage + enemy.strength + total(move.poison) + total(move.burn) : sum,
    0,
  );
  const elite = fight.elite ? (100 + RULES.eliteDamagePercent) / 100 : 1;
  const perTurn = (enemyDamage / pattern.length) * elite * (1 - (0.45 * character.block) / 100);

  const damagePerTurn = character.attack * { retaliate: 0.75, arcaneBlast: 1.15, backstab: 1 }[special] + 1;
  const specialFactor = 1 + getPassives(run).specialPercent / 100;
  const saved = (player.charges * character.attack * 0.8 + player.stored * 0.85) * specialFactor;
  const guard = (character.attack * enemy.guard) / 100;
  const weaken = Math.min(player.weaken, 3) * character.attack * 0.2;
  // One more turn for using what is saved. Without it, the player would rather wait than win.
  const turnsLeft = Math.max(enemy.hp + guard + weaken - saved, 0) / damagePerTurn + 1;

  return (
    character.hp - total(player.poison) - total(player.burn) - turnsLeft * perTurn + player.stamina * perTurn * 0.45
  );
}

function lookAhead(position: Position, turns: number): { value: number; action: ActionId } {
  let best = { value: -Infinity, action: 'rest' as ActionId };
  for (const { action, result, next } of nextPositions(position)) {
    let value: number;
    if (result === 'won') value = next.run.character.hp + 2;
    else if (result === 'lost') value = -1000 - turns * 10;
    else value = turns <= 1 ? judgePosition(next) : lookAhead(next, turns - 1).value;
    if (value > best.value) best = { value, action };
  }
  return best;
}

/** Uses the Special as soon as it lights up, attacks otherwise, and only defends against big hits. */
function actByInstinct(run: RunState, fight: FightState): ActionId {
  const { attack, defend, special } = getActions(run, fight);
  const { hp, guard } = fight.enemy;
  const hit = getIntent(run, fight).damage ?? 0;
  const kills = ({ available, damage }: typeof attack) => available && (damage ?? 0) >= hp;
  if (kills(special)) return 'special';
  if (kills(attack)) return 'attack';
  if (defend.available && (hit >= 9 || hit >= run.character.hp)) return 'defend';
  if (special.available && (special.damage ?? 0) >= 10) return 'special';
  const rested = fight.player.stamina >= run.character.maxStamina;
  return attack.available && (guard === 0 || rested) ? 'attack' : 'rest';
}

/**
 * Searches a whole fight, which is possible because fights have no randomness. Returns the most HP the
 * player can have left, or null if every way loses. A higher `width` compares more positions.
 */
export function bestFightResult(run: RunState, fight: FightState, width: number): number | null {
  let positions: (Position & { value: number })[] = [{ run, fight, value: 0 }];
  let best: number | null = null;
  for (let turn = 0; turn < 90 && positions.length > 0; turn++) {
    const found = new Map<string, Position & { value: number }>();
    for (const position of positions) {
      for (const { result, next } of nextPositions(position)) {
        const { hp } = next.run.character;
        if (result === 'lost' || (best !== null && hp <= best)) continue;
        if (result === 'won') best = hp;
        else found.set(JSON.stringify([hp, next.run.phoenixUsed, next.fight]), { ...next, value: judgePosition(next) });
      }
    }
    const limit = best;
    positions = [...found.values()].filter(({ run: { character } }) => limit === null || character.hp > limit);
    if (positions.length > width) positions = positions.sort((a, b) => b.value - a.value).slice(0, width);
  }
  return best;
}

// --- Choices between fights ---

/** Everything about a character that can make it stronger. */
export function measure(run: RunState): Values {
  const { hp, maxHp, attack, block, xp } = run.character;
  // HP is worth more shortly before the boss, so it is measured separately for each row.
  const row = Math.min(run.visited.length, RULES.mapRows);
  const upgrades = Object.entries(run.upgrades).filter(([id]) => UPGRADES[id as UpgradeId].passives);
  const rewards = [...run.relics, ...run.specialChanges].map((id) => [id, 1]);
  return {
    [`hp${row}`]: hp,
    maxHp,
    attack,
    block,
    xp: xp / RULES.xpPerLevel,
    ...Object.fromEntries([...upgrades, ...rewards]),
  };
}

const judge = (run: RunState, values: Values): number =>
  Object.entries(measure(run)).reduce((sum, [key, amount]) => sum + amount * (values[key] ?? 0), 0);

function withUpgrade(run: RunState, id: UpgradeId): RunState {
  const next = copyRun(run);
  next.upgrades = { ...run.upgrades, [id]: (run.upgrades[id] ?? 0) + 1 };
  changeStats(next.character, UPGRADES[id].stats ?? {});
  return next;
}

/** The character after gaining a reward. The run of the player and its randomness stay as they are. */
function withReward(run: RunState, id: RewardId): RunState {
  const next = JSON.parse(JSON.stringify(run)) as RunState;
  next.rng = { seed: 0, position: 0 }; // it can't know what Monkey's Paw will give
  gainReward(next, id, []);
  return next;
}

interface OfferValue {
  chosen: number;
  random: number;
}

/** What an upgrade is worth on average: the best of an offer, and a random one. */
function judgeOffers(classId: ClassId, values: Values): OfferValue {
  const run = createRun(classId, 1);
  const now = judge(run, values);
  const offers = Array.from({ length: 300 }, () => rollOffer(run));
  const gains = offers.map((offer) => offer.map((id) => judge(withUpgrade(run, id), values) - now));
  const average = (list: number[]) => list.reduce((sum, value) => sum + value, 0) / list.length;
  const chosen = average(gains.map((gain) => Math.max(...gain))) * (values.levelUpFactor ?? 1);
  return { chosen, random: average(gains.map(([first]) => first)) };
}

function judgeEffects(run: RunState, effects: EventEffect[], values: Values, offer: OfferValue): number {
  const next = copyRun(run);
  const { character } = next;
  let upgrades = 0;
  for (const effect of effects) {
    if (effect.type === 'heal') healCharacter(character, effect.amount);
    if (effect.type === 'healPercent') healCharacter(character, Math.round((character.maxHp * effect.percent) / 100));
    if (effect.type === 'loseHp') character.hp -= effect.amount;
    if (effect.type === 'gainXp') character.xp += effect.amount;
    if (effect.type === 'stats' && canChangeStats(character, effect.change)) changeStats(character, effect.change);
    if (effect.type === 'chooseUpgrade') upgrades += offer.chosen;
    if (effect.type === 'randomUpgrade') upgrades += offer.random;
    if (effect.type === 'randomSpecialChange') {
      const missing = getMissingSpecialChanges(run);
      upgrades += missing.reduce((sum, id) => sum + (values[id] ?? 0), 0) / missing.length;
    }
  }
  return character.hp <= 0 ? -20 : judge(next, values) + upgrades;
}

function judgeEventChoice(run: RunState, eventId: EventId, choiceId: string, values: Values, offer: OfferValue) {
  const outcomes = EVENTS[eventId].choices.find(({ id }) => id === choiceId)?.outcomes ?? [];
  return outcomes.reduce((sum, o) => sum + (o.chance / 100) * judgeEffects(run, o.effects, values, offer), 0);
}

const best = <T>(items: T[], value: (item: T) => number): T =>
  items.map((item) => ({ item, value: value(item) })).reduce((a, b) => (b.value > a.value ? b : a)).item;

const availableChoices = (run: RunState, eventId: EventId) =>
  getEventChoices(run, eventId).filter(({ available }) => available);

/** What entering a chamber of this type changes on average, over everything that can be inside. */
function judgeChamber(run: RunState, type: ChamberType, values: Values, offer: OfferValue): number {
  if (type === 'boss') return 0;
  const entered = copyRun(run);
  entered.visited = [...run.visited, type];
  const now = judge(entered, values);

  if (type === 'event') {
    const ids = Object.keys(EVENTS) as EventId[];
    const gains = ids.map((id) =>
      Math.max(...availableChoices(run, id).map((c) => judgeEventChoice(entered, id, c.id, values, offer))),
    );
    return gains.reduce((sum, gain) => sum + gain, 0) / ids.length - now;
  }

  const elite = type === 'elite';
  const { enemies } = FLOORS[run.floor - 1];
  const gains = enemies.map((enemyId) => {
    const hp = bestFightResult(run, createFight(run, enemyId, elite), 12);
    if (hp === null) return -8;
    const after = copyRun(entered);
    const { character } = after;
    const isClose = hp * 100 <= character.maxHp * 12;
    character.hp = Math.max(1, hp - Math.round((character.maxHp * MISTAKES_PERCENT) / 100));
    character.xp += elite ? RULES.eliteXp : RULES.fightXp;
    let upgrades = 0;
    while (character.xp >= RULES.xpPerLevel) {
      character.xp -= RULES.xpPerLevel;
      healCharacter(character, Math.round((character.maxHp * RULES.levelHealPercent) / 100));
      upgrades += offer.chosen;
    }
    return judge(after, values) + upgrades - now - (isClose ? 2 : 0);
  });
  return gains.reduce((sum, gain) => sum + gain, 0) / enemies.length;
}

function chooseChamber(run: RunState, values: Values, offer: OfferValue): Chamber {
  const reachable = getReachableChambers(run);
  if (reachable.length === 1) return reachable[0];
  const chambers = run.map.flat();
  const after = ({ next }: Chamber) => chambers.filter(({ id }) => next.includes(id));
  // Keeping more types of chambers open for later is worth a little.
  const openness = (chamber: Chamber): number => {
    const next = after(chamber);
    if (next.length === 0) return 0;
    return 0.1 * (new Set(next.map(({ type }) => type)).size - 1) + 0.6 * Math.max(...next.map(openness));
  };
  const gains = new Map<ChamberType, number>();
  for (const { type } of reachable) {
    if (!gains.has(type)) gains.set(type, judgeChamber(run, type, values, offer));
  }
  return best(reachable, (chamber) => (gains.get(chamber.type) ?? 0) + openness(chamber));
}

/** The path with the most fights, counting an Elite as more than one because of its XP. */
function chooseMostFights(run: RunState): Chamber {
  const chambers = run.map.flat();
  const count = ({ type, next }: Chamber): number => {
    const later = chambers.filter(({ id }) => next.includes(id)).map(count);
    return { fight: 2, elite: 3, event: 1, boss: 0 }[type] + Math.max(0, ...later);
  };
  return best(getReachableChambers(run), count);
}

// --- Whole runs ---

export interface CarefulOptions {
  player?: PlayerKind;
  path?: PathStyle;
  values?: Values;
  /** Returns a number below 1. Used for random paths, the moves of the rash player, and `explore`. */
  random?: () => number;
  /** The chance that an upgrade or event choice is picked at random. */
  explore?: number;
  /** Called with the run each time the map is shown. */
  onMap?: (run: RunState) => void;
}

export function playCarefully(classId: ClassId, seed: number, options: CarefulOptions = {}): RunReport {
  const {
    player = 'careful',
    path = 'weigh',
    values = VALUES[classId],
    random = () => 0,
    explore = 0,
    onMap,
  } = options;
  const { turnsAhead, mistakesPercent } = PLAYERS[player];
  const offer = judgeOffers(classId, values);
  const pickRandom = <T>(items: T[]): T => items[Math.floor(random() * items.length)];

  return playToEnd(createRun(classId, seed), (run): Choice => {
    const { phase } = run;
    const explores = explore > 0 && random() < explore;
    switch (phase.type) {
      case 'map': {
        onMap?.(run);
        const chamber =
          path === 'weigh'
            ? chooseChamber(run, values, offer)
            : path === 'fights'
              ? chooseMostFights(run)
              : pickRandom(getReachableChambers(run));
        return { type: 'enterChamber', chamberId: chamber.id };
      }
      case 'fight': {
        if (mistakesPercent > 0 && random() * 100 < mistakesPercent) {
          const possible = Object.values(getActions(run, phase.fight)).filter(({ available }) => available);
          return { type: 'action', action: pickRandom(possible).action };
        }
        const plans = turnsAhead > 0 && phase.fight.turn < PATIENCE;
        const action = plans
          ? lookAhead({ run, fight: phase.fight }, turnsAhead).action
          : actByInstinct(run, phase.fight);
        return { type: 'action', action };
      }
      case 'event': {
        const { eventId } = phase;
        const choices = availableChoices(run, eventId);
        const choice = explores
          ? pickRandom(choices)
          : best(choices, ({ id }) => judgeEventChoice(run, eventId, id, values, offer));
        return { type: 'event', choiceId: choice.id };
      }
      case 'upgrade': {
        const upgradeId = explores
          ? pickRandom(phase.options)
          : best(phase.options, (id) => judge(withUpgrade(run, id), values));
        return { type: 'upgrade', upgradeId };
      }
      case 'reward': {
        const rewardId = explores
          ? pickRandom(phase.options)
          : best(phase.options, (id) => judge(withReward(run, id), values));
        return { type: 'reward', rewardId };
      }
      default:
        throw new Error('The run is over');
    }
  });
}
