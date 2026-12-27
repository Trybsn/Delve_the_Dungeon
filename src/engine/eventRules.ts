import { EVENTS } from '../content/events';

import { canChangeStats, changeStats, healCharacter } from './character';
import type { TextPart } from './describe';
import { describeEventChoice } from './describe';
import { pickWeighted } from './rng';
import type { EventChoiceDef, EventEffect, EventId, GameEvent, RunState } from './types';
import { gainRandomUpgrade } from './upgrades';

export interface EventChoiceInfo {
  id: string;
  name: string;
  /** One line for each possible outcome. */
  description: TextPart[][];
  available: boolean;
  reason?: string;
  /** A failed gamble would end the run. */
  canKill: boolean;
}

const hpLoss = (effects: EventEffect[]) =>
  effects.reduce((sum, effect) => sum + (effect.type === 'loseHp' ? effect.amount : 0), 0);

function unavailableReason(run: RunState, choice: EventChoiceDef): string | undefined {
  const isCertain = choice.outcomes.length === 1;
  if (isCertain && hpLoss(choice.outcomes[0].effects) >= run.character.hp) return 'Not enough HP';
  const effects = choice.outcomes.flatMap((outcome) => outcome.effects);
  const statsAllowed = effects.every(
    (effect) => effect.type !== 'stats' || canChangeStats(run.character, effect.change),
  );
  return statsAllowed ? undefined : 'A stat would become too low';
}

export function getEventChoices(run: RunState, eventId: EventId): EventChoiceInfo[] {
  return EVENTS[eventId].choices.map((choice) => {
    const reason = unavailableReason(run, choice);
    return {
      id: choice.id,
      name: choice.name,
      description: describeEventChoice(choice),
      available: reason === undefined,
      reason,
      canKill: choice.outcomes.length > 1 && choice.outcomes.some(({ effects }) => hpLoss(effects) >= run.character.hp),
    };
  });
}

/** Applies a choice. Returns true if the player may now choose an upgrade. */
export function applyEventChoice(run: RunState, eventId: EventId, choiceId: string, events: GameEvent[]): boolean {
  const choice = EVENTS[eventId].choices.find(({ id }) => id === choiceId);
  if (!choice) throw new Error(`Unknown choice: ${choiceId}`);
  const reason = unavailableReason(run, choice);
  if (reason) throw new Error(`${choiceId} is unavailable: ${reason}`);

  let outcomeIndex = 0;
  if (choice.outcomes.length > 1) {
    outcomeIndex = pickWeighted(
      run.rng,
      choice.outcomes.map(({ chance }) => chance),
    );
    events.push({ type: 'eventOutcome', outcomeIndex });
  }

  const { effects } = choice.outcomes[outcomeIndex];
  for (const effect of effects) applyEffect(run, effect, events);
  return effects.some((effect) => effect.type === 'chooseUpgrade');
}

function applyEffect(run: RunState, effect: EventEffect, events: GameEvent[]): void {
  const { character } = run;
  switch (effect.type) {
    case 'heal':
    case 'healPercent': {
      const amount = effect.type === 'heal' ? effect.amount : Math.round((character.maxHp * effect.percent) / 100);
      events.push({ type: 'healed', target: 'player', amount: healCharacter(character, amount) });
      break;
    }
    case 'loseHp':
      character.hp = Math.max(character.hp - effect.amount, 0);
      events.push({ type: 'damage', target: 'player', amount: effect.amount, blocked: 0, source: 'event' });
      break;
    case 'gainXp':
      character.xp += effect.amount;
      events.push({ type: 'xpGained', amount: effect.amount });
      break;
    case 'stats':
      changeStats(character, effect.change);
      events.push({ type: 'statsChanged', change: effect.change });
      break;
    case 'randomUpgrade':
      gainRandomUpgrade(run, events);
      break;
    case 'chooseUpgrade':
      break; // The run offers the upgrades after the event.
  }
}
