import { ENEMIES } from '@/content/enemies';
import { EVENTS } from '@/content/events';
import { UPGRADES } from '@/content/upgrades';
import type { EnemyId, GameEvent, RunState, TextPart } from '@/engine';
import { describeStats } from '@/engine';

/** One line about the last turn, also read out by screen readers. */
export function describeTurn(events: GameEvent[], enemyId: EnemyId): string {
  const enemy = ENEMIES[enemyId].name;
  const parts: string[] = [];
  // Said once is enough, and keeps the message within two lines.
  let saidUnit = false;
  const unit = () => {
    if (saidUnit) return '';
    saidUnit = true;
    return ' damage';
  };
  for (const event of events) {
    if (event.type === 'playerActed' && event.action === 'rest') parts.push('You rest.');
    if (event.type === 'enemyActed' && event.move.type !== 'attack') parts.push(`${enemy} uses ${event.move.name}.`);
    if (event.type === 'damage' && event.target === 'enemy') {
      const source = { thorns: 'Thorns deal', poison: 'Poison deals', burn: 'Burn deals' }[event.source as string];
      parts.push(`${source ?? 'You deal'} ${event.amount}${unit()}.`);
    }
    if (event.type === 'damage' && event.target === 'player') {
      const blocked = event.blocked > 0 ? ` (${event.blocked} blocked)` : '';
      const source = { poison: 'Poison', burn: 'Burn' }[event.source as string] ?? enemy;
      parts.push(`${source} deals ${event.amount}${unit()}${blocked}.`);
    }
  }
  return parts.join(' ');
}

/** What a finished fight, an event or an upgrade changed. Shown above the next phase. */
export function describeResult(events: GameEvent[], enemyId?: EnemyId): TextPart[] {
  const start = events.findIndex(({ type }) => type === 'fightWon');
  const parts: TextPart[] = [];
  events.slice(Math.max(start, 0)).forEach((event, i, list) => {
    switch (event.type) {
      case 'fightWon':
        parts.push({ text: `${enemyId ? ENEMIES[enemyId].name : 'Enemy'} defeated`, tone: 'neutral' });
        break;
      case 'damage':
        parts.push({ text: `−${event.amount} HP`, tone: 'bad' });
        break;
      case 'healed':
        // Every level-up heals to full, so it isn't worth a message. The floor has its own.
        if (event.amount > 0 && list[i - 1]?.type !== 'levelUp' && list[i + 1]?.type !== 'floorReached')
          parts.push({ text: `+${event.amount} HP`, tone: 'good' });
        break;
      case 'floorReached':
        parts.push({ text: 'Fully healed', tone: 'good' });
        break;
      case 'xpGained':
        parts.push({ text: `+${event.amount} XP`, tone: 'good' });
        break;
      case 'upgradeGained':
        parts.push({ text: `You gain ${UPGRADES[event.upgradeId].name}`, tone: 'good' });
        break;
      case 'statsChanged':
        if (list[i - 1]?.type !== 'upgradeGained') parts.push(...describeStats(event.change));
        break;
    }
  });
  return parts;
}

/** What ended the run. `before` is the state in which the last choice was made. */
export function describeDefeat({ phase }: RunState): string {
  if (phase.type === 'fight') {
    return `${phase.fight.elite ? 'Elite ' : ''}${ENEMIES[phase.fight.enemyId].name} defeated you.`;
  }
  return phase.type === 'event' ? `The ${EVENTS[phase.eventId].name} took your last HP.` : '';
}
