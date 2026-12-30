import type { EnemyDef, EnemyId } from '../engine/types';

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  // Floor 1
  slime: {
    name: 'Slime',
    hp: 24,
    pattern: [
      { name: 'Slam', type: 'attack', damage: 6 },
      { name: 'Slam', type: 'attack', damage: 6 },
      { name: 'Guard', type: 'guard', percent: 50 },
    ],
  },
  bat: {
    name: 'Bat',
    hp: 20,
    pattern: [
      { name: 'Drain Bite', type: 'attack', damage: 5, drainPercent: 50 },
      { name: 'Drain Bite', type: 'attack', damage: 5, drainPercent: 50 },
      { name: 'Screech', type: 'weaken', turns: 2 },
    ],
  },
  goblin: {
    name: 'Goblin',
    hp: 22,
    pattern: [
      { name: 'Stab', type: 'attack', damage: 6 },
      { name: 'Lunge', type: 'attack', damage: 9 },
      { name: 'Steal', type: 'drainStamina', amount: 1 },
    ],
  },
  slimeKing: {
    name: 'Slime King',
    hp: 56,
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
    hp: 40,
    pattern: [
      { name: 'Axe Swing', type: 'attack', damage: 9 },
      { name: 'Guard', type: 'guard', percent: 60 },
      { name: 'Skull Splitter', type: 'attack', damage: 16 },
    ],
  },
  spider: {
    name: 'Spider',
    hp: 34,
    // It only attacks, so the Rogue can't use Backstab.
    pattern: [
      { name: 'Venom Bite', type: 'attack', damage: 5, poison: { damage: 2, turns: 3 } },
      { name: 'Pounce', type: 'attack', damage: 9 },
      { name: 'Leg Stab', type: 'attack', damage: 6 },
    ],
  },
  cultist: {
    name: 'Cultist',
    hp: 40,
    pattern: [
      { name: 'Ritual', type: 'strength', amount: 3 },
      { name: 'Dark Bolt', type: 'attack', damage: 7 },
      { name: 'Dark Bolt', type: 'attack', damage: 7 },
    ],
  },
  necromancer: {
    name: 'Necromancer',
    hp: 94,
    pattern: [
      { name: 'Curse', type: 'weaken', turns: 2 },
      { name: 'Bone Spear', type: 'attack', damage: 16 },
      { name: 'Heal', type: 'heal', amount: 6 },
      { name: 'Bone Spear', type: 'attack', damage: 16 },
      { name: 'Dark Pact', type: 'strength', amount: 3 },
    ],
  },

  // Floor 3
  golem: {
    name: 'Golem',
    hp: 72,
    pattern: [
      { name: 'Stone Fist', type: 'attack', damage: 11 },
      { name: 'Charge Up', type: 'charge' },
      { name: 'Smash', type: 'attack', damage: 29 },
      { name: 'Guard', type: 'guard', percent: 75 },
    ],
  },
  wraith: {
    name: 'Wraith',
    hp: 60,
    pattern: [
      { name: 'Drain', type: 'drainStamina', amount: 2 },
      { name: 'Soul Rend', type: 'attack', damage: 14 },
      { name: 'Soul Rend', type: 'attack', damage: 14 },
    ],
  },
  darkKnight: {
    name: 'Dark Knight',
    hp: 68,
    pattern: [
      { name: 'Guard', type: 'guard', percent: 65 },
      { name: 'Sword Cut', type: 'attack', damage: 14 },
      { name: 'Battle Cry', type: 'strength', amount: 3 },
      { name: 'Execute', type: 'attack', damage: 20 },
    ],
  },
  dragon: {
    name: 'Dragon',
    hp: 138,
    pattern: [
      { name: 'Claw', type: 'attack', damage: 11 },
      { name: 'Ember Breath', type: 'attack', damage: 5, burn: { damage: 3, turns: 3 } },
      { name: 'Inhale', type: 'charge' },
      { name: 'Fire Breath', type: 'attack', damage: 29 },
      { name: 'Guard', type: 'guard', percent: 60 },
    ],
  },
};
