import type { EnemyMove, EventChoiceDef, EventEffect, StatChange } from './types';

/** Texts written from the same numbers the rules use, so they can't become outdated. */

/** A piece of text, and whether it is good or bad for the player. */
export interface TextPart {
  text: string;
  tone: 'good' | 'bad' | 'neutral';
}

const STAT_TEXTS: Record<keyof StatChange, (amount: string) => string> = {
  maxHp: (amount) => `${amount} max HP`,
  attack: (amount) => `${amount} attack damage`,
  block: (amount) => `${amount}% block`,
  maxStamina: (amount) => `${amount} max stamina`,
  maxHpPercent: (amount) => `${amount}% max HP`,
  // "−50% block" would look like percentage points.
  blockPercent: (amount) => `Lose ${amount.slice(1)}% of your block`,
  blockTo: (amount) => `Block is set to ${amount.slice(1)}%`,
};

export const STATS = Object.keys(STAT_TEXTS) as (keyof StatChange)[];

export function describeStat(stat: keyof StatChange, amount: number): TextPart {
  const signed = amount < 0 ? `−${-amount}` : `+${amount}`;
  return { text: STAT_TEXTS[stat](signed), tone: amount < 0 ? 'bad' : 'good' };
}

export function describeStats(change: StatChange): TextPart[] {
  return STATS.filter((stat) => change[stat]).map((stat) => describeStat(stat, change[stat] ?? 0));
}

function describeEffect(effect: EventEffect, special: string): TextPart[] {
  switch (effect.type) {
    case 'heal':
      return [{ text: `heal ${effect.amount} HP`, tone: 'good' }];
    case 'healPercent':
      return [{ text: `heal ${effect.percent}% of max HP`, tone: 'good' }];
    case 'loseHp':
      return [{ text: `lose ${effect.amount} HP`, tone: 'bad' }];
    case 'gainXp':
      return [{ text: `gain ${effect.amount} XP`, tone: 'good' }];
    case 'stats':
      return describeStats(effect.change);
    case 'chooseUpgrade':
      return [{ text: 'choose an upgrade', tone: 'good' }];
    case 'randomUpgrade':
      return [{ text: 'gain a random upgrade', tone: 'good' }];
    case 'randomSpecialChange':
      return [{ text: `+1 random change to ${special}`, tone: 'good' }];
  }
}

const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1);

/**
 * One line for each possible outcome, starting with its chance if the result isn't certain.
 * `special` is the name of the player's Special.
 */
export function describeEventChoice(choice: EventChoiceDef, special: string): TextPart[][] {
  return choice.outcomes.map(({ chance, effects }) => {
    const parts: TextPart[] =
      effects.length > 0
        ? effects.flatMap((effect) => describeEffect(effect, special))
        : [{ text: 'nothing happens', tone: 'neutral' }];
    const [first, ...rest] = parts;
    const text = chance === 100 ? capitalize(first.text) : `${chance}%: ${first.text}`;
    return [{ ...first, text }, ...rest];
  });
}

/** Only names Poison and Burn. Their status icons explain them, once the player has them. */
function describeAttackExtra({ drainPercent, poison, burn }: EnemyMove & { type: 'attack' }): string {
  if (drainPercent) return ` and heals for ${drainPercent}% of the damage you take`;
  if (poison) return ' and applies Poison';
  if (burn) return ' and applies Burn';
  return '';
}

/**
 * Explains an enemy's move, without repeating its name. Only attacks show exact numbers before they
 * happen. `damage` is the current damage of an attack, as in the intent. `guardReversed` is the effect
 * of Guard Breaker.
 */
export function describeMove(move: EnemyMove, damage = 0, guardReversed = false): string {
  switch (move.type) {
    case 'attack':
      return `Deals ${damage} damage${describeAttackExtra(move)}.`;
    case 'guard':
      return `Takes ${guardReversed ? 'more' : 'less'} damage during your next turn.`;
    case 'weaken':
      return 'Your Attack and Special deal less damage for a few turns.';
    case 'drainStamina':
      return 'Takes away some of your stamina.';
    case 'strength':
      return 'Makes all its later attacks stronger.';
    case 'heal':
      return 'Restores some of its HP.';
    case 'charge':
      return 'Prepares a big attack for its next turn.';
    case 'frozen':
      return 'Its action is cancelled this turn.';
  }
}
