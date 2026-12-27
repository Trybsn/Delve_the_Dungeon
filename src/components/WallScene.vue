<template>
  <!-- A piece of the dungeon: a brick wall with two torches, and a floor that the content stands on. -->
  <div class="scene" aria-hidden="true">
    <span v-for="side in ['left', 'right']" :key="side" class="torch" :class="side"><PixelSprite :rows="TORCH" /></span>
    <slot />
  </div>
</template>

<script setup lang="ts">
import PixelSprite from './PixelSprite.vue';

import { TORCH } from '@/sprites/events';
</script>

<style scoped>
.scene {
  --pixel: 0.1875rem;
  --floor: 2.75rem;

  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 0 1.5rem 1.25rem;
  overflow: hidden;
  background:
    linear-gradient(
      transparent 0 calc(100% - var(--floor)),
      var(--stone) 0 calc(100% - var(--floor) + 0.375rem),
      #2a2446 0
    ),
    var(--bricks) var(--wall);
}

.torch {
  position: absolute;
  top: max(0.75rem, 30% - 2.5rem);
}

.torch.left {
  left: 14%;
}

.torch.right {
  right: 14%;
}

/* Two steps of light on the wall. */
.torch::before {
  position: absolute;
  top: calc(6 * var(--pixel));
  left: 50%;
  width: 14rem;
  height: 14rem;
  content: '';
  background: radial-gradient(circle, rgb(255 181 69 / 13%) 0 3.75rem, rgb(255 181 69 / 6%) 0 6.5rem, transparent 0);
  transform: translate(-50%, -50%);
}

.torch svg {
  position: relative;
}
</style>
