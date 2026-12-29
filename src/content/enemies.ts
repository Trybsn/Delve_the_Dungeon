import type { EnemyDef, EnemyId } from '../engine/types';

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  // Floor 1
  slime: {
    name: 'Slime',
    hp: 20,
    pattern: [
      { name: 'Slam', type: 'attack', damage: 6 },
      { name: 'Slam', type: 'attack', damage: 6 },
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
      { name: 'Stab', type: 'attack', damage: 5 },
      { name: 'Steal', type: 'drainStamina', amount: 1 },
      { name: 'Lunge', type: 'attack', damage: 9 },
    ],
  },
  slimeKing: {
    name: 'Slime King',
    hp: 55,
    enragedPercent: 50,
    pattern: [
      { name: 'Crown Bash', type: 'attack', damage: 7 },
      { name: 'Guard', type: 'guard', percent: 50 },
      { name: 'Royal Crush', type: 'attack', damage: 12 },
    ],
  },

  // Floor 2
  skeleton: {
    name: 'Skeleton',
    hp: 32,
    pattern: [
      { name: 'Guard', type: 'guard', percent: 60 },
      { name: 'Skull Splitter', type: 'attack', damage: 14 },
      { name: 'Axe Swing', type: 'attack', damage: 8 },
    ],
  },
  spider: {
    name: 'Spider',
    hp: 26,
    pattern: [
      { name: 'Venom Bite', type: 'attack', damage: 5, poison: { damage: 2, turns: 3 } },
      { name: 'Pounce', type: 'attack', damage: 8 },
      { name: 'Web', type: 'drainStamina', amount: 1 },
    ],
  },
  cultist: {
    name: 'Cultist',
    hp: 28,
    pattern: [
      { name: 'Ritual', type: 'strength', amount: 3 },
      { name: 'Dark Bolt', type: 'attack', damage: 6 },
      { name: 'Dark Bolt', type: 'attack', damage: 6 },
    ],
  },
  necromancer: {
    name: 'Necromancer',
    hp: 95,
    pattern: [
      { name: 'Curse', type: 'weaken', turns: 3 },
      { name: 'Bone Spear', type: 'attack', damage: 12 },
      { name: 'Bone Spear', type: 'attack', damage: 12 },
      { name: 'Heal', type: 'heal', amount: 10 },
    ],
  },

  // Floor 3
  golem: {
    name: 'Golem',
    hp: 55,
    pattern: [
      { name: 'Stone Fist', type: 'attack', damage: 10 },
      { name: 'Charge Up', type: 'charge' },
      { name: 'Smash', type: 'attack', damage: 26 },
      { name: 'Guard', type: 'guard', percent: 75 },
    ],
  },
  wraith: {
    name: 'Wraith',
    hp: 42,
    pattern: [
      { name: 'Drain', type: 'drainStamina', amount: 2 },
      { name: 'Soul Rend', type: 'attack', damage: 13 },
      { name: 'Soul Rend', type: 'attack', damage: 13 },
    ],
  },
  darkKnight: {
    name: 'Dark Knight',
    hp: 48,
    pattern: [
      { name: 'Guard', type: 'guard', percent: 65 },
      { name: 'Sword Cut', type: 'attack', damage: 12 },
      { name: 'Battle Cry', type: 'strength', amount: 3 },
      { name: 'Execute', type: 'attack', damage: 18 },
    ],
  },
  dragon: {
    name: 'Dragon',
    hp: 110,
    pattern: [
      { name: 'Claw', type: 'attack', damage: 11 },
      { name: 'Ember Breath', type: 'attack', damage: 5, burn: { damage: 2, turns: 3 } },
      { name: 'Inhale', type: 'charge' },
      { name: 'Fire Breath', type: 'attack', damage: 26 },
      { name: 'Guard', type: 'guard', percent: 60 },
    ],
  },
};
