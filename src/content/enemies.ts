import type { EnemyDef, EnemyId } from '../engine/types';

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  slime: {
    name: 'Slime',
    hp: 20,
    pattern: [
      { name: 'Attack', type: 'attack', damage: 6 },
      { name: 'Attack', type: 'attack', damage: 6 },
      { name: 'Guard', type: 'guard', percent: 50 },
    ],
  },
  bat: {
    name: 'Bat',
    hp: 16,
    pattern: [
      { name: 'Drain Bite', type: 'attack', damage: 5, drainPercent: 50 },
      { name: 'Drain Bite', type: 'attack', damage: 5, drainPercent: 50 },
      { name: 'Screech', type: 'weaken', turns: 2 },
    ],
  },
  goblin: {
    name: 'Goblin',
    hp: 18,
    pattern: [
      { name: 'Attack', type: 'attack', damage: 5 },
      { name: 'Steal', type: 'drainStamina', amount: 1 },
      { name: 'Heavy Attack', type: 'attack', damage: 9 },
    ],
  },
  slimeKing: {
    name: 'Slime King',
    hp: 55,
    enragedPercent: 50,
    pattern: [
      { name: 'Attack', type: 'attack', damage: 7 },
      { name: 'Guard', type: 'guard', percent: 50 },
      { name: 'Heavy Attack', type: 'attack', damage: 12 },
    ],
  },
};
