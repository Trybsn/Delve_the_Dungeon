/** All classes and enemies. */
import { CLASS_SPRITES, PORTRAITS } from './classes.mjs';
import { FLOOR_1 } from './floor1.mjs';
import { FLOOR_2 } from './floor2.mjs';
import { FLOOR_3 } from './floor3.mjs';

export { CLASS_SPRITES, PORTRAITS };
export const ENEMY_SPRITES = { ...FLOOR_1, ...FLOOR_2, ...FLOOR_3 };
