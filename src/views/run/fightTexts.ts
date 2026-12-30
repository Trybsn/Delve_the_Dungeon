import type { StatusInfo } from '@/components/FighterPanel.vue';
import { ENEMIES } from '@/content/enemies';
import { RULES } from '@/content/rules';
import type { FightState, StatusEffect } from '@/engine';

const count = (amount: number, word: string) => `${amount} ${word}${amount === 1 ? '' : 's'}`;

function damageStatuses(who: string, poison: StatusEffect | null, burn: StatusEffect | null): StatusInfo[] {
  const list: StatusInfo[] = [];
  if (poison) {
    list.push({
      id: 'poison',
      name: 'Poison',
      value: `${poison.turns}`,
      text: `${who} ${poison.damage} damage at the end of each turn, for ${count(poison.turns, 'more turn')}.`,
    });
  }
  if (burn) {
    list.push({
      id: 'burn',
      name: 'Burn',
      value: `${burn.turns}`,
      text: `${who} ${burn.damage} damage after your action each turn, for ${count(burn.turns, 'more turn')}.`,
    });
  }
  return list;
}

/** `guardReversed` is the effect of Guard Breaker. */
export function getEnemyStatuses({ enemyId, enemy }: FightState, guardReversed: boolean): StatusInfo[] {
  const { enragedPercent } = ENEMIES[enemyId];
  const list: StatusInfo[] = [];
  if (enemy.guard > 0) {
    list.push({
      id: 'guard',
      name: 'Guard',
      value: `${enemy.guard}%`,
      text: `Takes ${enemy.guard}% ${guardReversed ? 'more damage this turn, because of Guard Breaker' : 'less damage this turn'}.`,
    });
  }
  if (enemy.strength > 0) {
    list.push({
      id: 'strength',
      name: 'Strength',
      value: `${enemy.strength}`,
      text: `Its attacks deal ${enemy.strength} more damage.`,
    });
  }
  if (enragedPercent && enemy.hp * 2 < enemy.maxHp) {
    list.push({
      id: 'enraged',
      name: 'Enraged',
      text: `Its attacks deal ${enragedPercent}% more damage while it is below half HP.`,
    });
  }
  return [...list, ...damageStatuses('It takes', enemy.poison, enemy.burn)];
}

export function getPlayerStatuses({ player }: FightState): StatusInfo[] {
  const list: StatusInfo[] = [];
  if (player.weaken > 0) {
    list.push({
      id: 'weaken',
      name: 'Weakened',
      value: `${player.weaken}`,
      text: `Your Attack and Special deal ${RULES.weakenPercent}% less damage for ${count(player.weaken, 'more turn')}.`,
    });
  }
  return [...list, ...damageStatuses('You take', player.poison, player.burn)];
}
