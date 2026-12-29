import type { FloorDef } from '../engine/types';

/** Floor 1 is the first entry. */
export const FLOORS: FloorDef[] = [
  { enemies: ['slime', 'bat', 'goblin'], boss: 'slimeKing' },
  { enemies: ['skeleton', 'spider', 'cultist'], boss: 'necromancer' },
  { enemies: ['golem', 'wraith', 'darkKnight'], boss: 'dragon' },
];
