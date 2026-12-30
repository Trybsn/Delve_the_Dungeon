<template>
  <div class="scenery" :class="[room, layer]" aria-hidden="true">
    <i v-for="name in PIECES[room][layer]" :key="name" :class="name" :style="styleOf(name)" />
  </div>
</template>

<script lang="ts">
import type { EnemyId } from '@/engine';
import type { ROOM_PIECES } from '@/sprites/rooms';

type PieceName = keyof typeof ROOM_PIECES;
type Room = 'floor1' | 'floor2' | 'floor3' | Extract<EnemyId, 'slimeKing' | 'necromancer' | 'dragon'>;

/**
 * What stands behind and in front of the enemy, from back to front. Normal fights only have a little of it. Slime,
 * rituals and piles of gold are kept for the bosses.
 */
const PIECES: Record<Room, Record<'back' | 'front', PieceName[]>> = {
  floor1: { back: ['downPipe', 'dryPipe', 'drain'], front: [] },
  floor2: { back: ['skullHeap', 'looseSkulls', 'scatteredBones'], front: [] },
  floor3: { back: ['clawMarks'], front: [] },
  slimeKing: {
    back: ['smallOutlet', 'largeOutlet', 'sewerPipe', 'slimeSplash', 'slimeGround'],
    front: ['slimePool'],
  },
  necromancer: {
    back: ['bloodSign', 'graves', 'skullPile', 'ritualCircle', 'lyingSkeleton', 'looseSkulls'],
    front: ['bonesLeft', 'bonesRight'],
  },
  dragon: {
    back: ['goldHillLeft', 'goldHillRight', 'goldEdge', 'looseCoins'],
    front: ['goldFrontLeft', 'goldFrontRight'],
  },
};

/** Each boss has its own room. All other fights on a floor share one. */
export const getRoom = (enemyId: EnemyId, floor: number): Room =>
  enemyId in PIECES ? (enemyId as Room) : (`floor${floor}` as Room);
</script>

<script setup lang="ts">
import { ROOM_PIECES as pictures } from '@/sprites/rooms';

/** The scenery of a fight, in one layer behind the enemy and one in front of it. */
defineProps<{ room: Room; layer: 'back' | 'front' }>();

const styleOf = (name: PieceName) => {
  const { src, width, height } = pictures[name];
  return { '--width': width, '--height': height, backgroundImage: `url("${src}")` };
};
</script>

<style scoped>
/*
 * It covers the wall and the ground of the enemy, and a part of the ground below, where the player stands.
 * The pixels are as large as those of the wall. `--floor` is where the wall ends, seen from the bottom.
 */
.scenery {
  --unit: 0.1875rem;
  --below: 4.5rem;
  --wall-end: calc(var(--below) + var(--floor));

  position: absolute;
  inset: 0 0 calc(-1 * var(--below));
  overflow: hidden;
  pointer-events: none;
}

i {
  position: absolute;
  width: calc(var(--width) * var(--unit));
  height: calc(var(--height) * var(--unit));
  background-size: calc(var(--width) * var(--unit)) calc(var(--height) * var(--unit));
  image-rendering: pixelated;
}

/* --- Floor 1 --- */

.dryPipe {
  top: calc(3 * var(--unit));
}

.downPipe {
  top: calc(5 * var(--unit));
  bottom: var(--wall-end);
  left: calc(4 * var(--unit));
  height: auto;
}

.drain {
  top: calc(24 * var(--unit));
  left: calc(27 * var(--unit));
}

/* --- Slime King --- */

.dryPipe,
.sewerPipe,
.slimeGround {
  left: 0;
  width: 100%;
}

.sewerPipe {
  top: calc(2 * var(--unit));
}

/* The slime falls down to the ground, which hides its end. */
.largeOutlet,
.smallOutlet {
  bottom: calc(var(--wall-end) - 0.75rem);
  height: auto;
}

.largeOutlet {
  top: calc(17 * var(--unit));
  left: calc(3 * var(--unit));
}

.smallOutlet {
  top: calc(19 * var(--unit));
  left: calc(37 * var(--unit));
}

.slimeSplash {
  top: calc(20 * var(--unit));
  right: calc(16 * var(--unit));
}

.slimeGround {
  bottom: calc(var(--wall-end) - 37 * var(--unit));
}

/* In the middle below the boss, whose sprite has its own pixel size. */
.slimePool,
.ritualCircle {
  right: calc(1rem + (var(--enemy-columns) * var(--pixel) - var(--width) * var(--unit)) / 2);
}

.slimePool {
  bottom: calc(var(--below) - 4 * var(--unit));
}

/* --- Necromancer --- */

.bloodSign {
  top: calc(2 * var(--unit));
  left: calc(29 * var(--unit));
}

.graves {
  top: calc(44 * var(--unit));
  left: calc(5 * var(--unit));
}

.skullPile {
  bottom: calc(var(--wall-end) - 8 * var(--unit));
  left: calc(-14 * var(--unit));
}

.ritualCircle {
  bottom: calc(var(--below) - 13 * var(--unit));
}

.bonesLeft,
.bonesRight {
  bottom: calc(var(--below) - 3 * var(--unit));
}

/* It starts at the left edge of the boss. */
.bonesLeft {
  right: calc(1rem + var(--enemy-columns) * var(--pixel) - var(--width) * var(--unit));
}

.bonesRight {
  right: calc(2 * var(--unit));
}

.looseSkulls {
  bottom: calc(var(--below) - 13 * var(--unit));
  left: calc(2 * var(--unit));
}

.lyingSkeleton {
  right: calc(4 * var(--unit));
  bottom: 0;
}

.scatteredBones {
  right: calc(3 * var(--unit));
  bottom: calc(var(--below) - 14 * var(--unit));
}

.skullHeap {
  bottom: calc(var(--wall-end) - 6 * var(--unit));
  left: calc(3 * var(--unit));
}

/* --- Floor 3 --- */

.clawMarks {
  top: calc(13 * var(--unit));
  left: calc(26 * var(--unit));
}

/* --- Dragon --- */

/* Only the top of the hills is shown, so that they are as high as the room allows. */
.goldHillLeft,
.goldHillRight {
  bottom: var(--below);
}

.goldHillLeft {
  left: 0;
  height: 52%;
}

.goldHillRight {
  right: 0;
  height: 70%;
}

.goldFrontLeft,
.goldFrontRight {
  bottom: calc(var(--below) - 5 * var(--unit));
}

.goldFrontLeft {
  left: 0;
}

.goldFrontRight {
  right: 0;
}

.goldEdge {
  display: none;
}

.looseCoins {
  left: 0;
  bottom: 0;
  width: 100%;
}

/* A phone has no space for the pile, because the name and HP of the enemy are there. */
@media (max-width: 699px) {
  .skullHeap,
  .skullPile {
    display: none;
  }
}

/* Very small phones: nothing is behind the names and HP. */
@media (max-height: 700px) {
  .drain {
    top: calc(13 * var(--unit));
    left: calc(24 * var(--unit));
  }

  .graves,
  .smallOutlet,
  .lyingSkeleton,
  .looseSkulls,
  .looseCoins {
    display: none;
  }

  .ritualCircle {
    bottom: calc(var(--below) - 9 * var(--unit));
  }

  .clawMarks {
    top: var(--unit);
  }

  .goldHillLeft {
    height: 36%;
  }
}

@media (min-width: 700px) {
  .graves {
    display: none;
  }

  /* The Dragon's room contains the player, too. The gold ends above the player's name. */
  .dragon {
    --below: 0rem;
    --hill-end: calc(var(--floor) + 4 * var(--unit));
  }

  .goldHillLeft,
  .goldHillRight {
    bottom: var(--hill-end);
  }

  .goldHillLeft {
    height: 38%;
  }

  .goldHillRight {
    height: 58%;
  }

  .goldEdge {
    bottom: calc(var(--hill-end) - var(--height) * var(--unit));
    left: 0;
    display: block;
    width: 100%;
  }

  .goldFrontRight {
    bottom: calc(var(--front) - 7 * var(--unit));
    /* Not wider than the Dragon, because the player's HP and stamina are next to it. */
    width: calc(var(--enemy-columns) * var(--pixel) + 1rem);
    background-position: right top;
  }

  .goldFrontLeft,
  .looseCoins {
    display: none;
  }
}
</style>
