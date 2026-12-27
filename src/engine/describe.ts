import type { EventChoiceDef, EventEffect, StatChange } from './types';

/** Texts written from the same numbers the rules use, so they can't become outdated. */

const signed = (value: number) => (value < 0 ? `−${-value}` : `+${value}`);

export function describeStats(change: StatChange): string {
  const parts: string[] = [];
  if (change.maxHp) parts.push(`${signed(change.maxHp)} max HP`);
  if (change.attack) parts.push(`${signed(change.attack)} attack value`);
  if (change.block) parts.push(`${signed(change.block)} percentage points of block`);
  if (change.maxStamina) parts.push(`${signed(change.maxStamina)} max stamina`);
  return parts.join(', ');
}

function describeEffect(effect: EventEffect): string {
  switch (effect.type) {
    case 'heal':
      return `heal ${effect.amount} HP`;
    case 'healPercent':
      return `heal ${effect.percent}% of max HP`;
    case 'loseHp':
      return `lose ${effect.amount} HP`;
    case 'gainXp':
      return `gain ${effect.amount} XP`;
    case 'stats':
      return describeStats(effect.change);
    case 'chooseUpgrade':
      return 'choose an upgrade';
    case 'randomUpgrade':
      return 'gain a random upgrade';
  }
}

/** One line for each possible outcome, with its chance if the result isn't certain. */
export function describeEventChoice(choice: EventChoiceDef): string[] {
  return choice.outcomes.map(({ chance, effects }) => {
    const text = effects.length > 0 ? effects.map(describeEffect).join(', ') : 'nothing happens';
    return chance === 100 ? text[0].toUpperCase() + text.slice(1) : `${chance}%: ${text}`;
  });
}
