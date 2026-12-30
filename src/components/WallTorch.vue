<template>
  <span class="torch" aria-hidden="true"><PixelSprite :rows="TORCHES[floor]" /></span>
</template>

<script setup lang="ts">
import PixelSprite from './PixelSprite.vue';

import { TORCHES } from '@/sprites/events';

/** A torch with its light on the wall. Where it hangs is up to the scene, which also sets the size with `--pixel`. */
defineProps<{ floor: number }>();
</script>

<style scoped>
.torch {
  position: absolute;
}

/* Two steps of light on the wall. */
.torch::before {
  position: absolute;
  top: calc(6 * var(--pixel));
  left: 50%;
  width: 14rem;
  height: 14rem;
  content: '';
  background: radial-gradient(
    circle,
    rgb(var(--glow) / var(--glow-near)) 0 3.75rem,
    rgb(var(--glow) / var(--glow-far)) 0 6.5rem,
    transparent 0
  );
  transform: translate(-50%, -50%);
}

.torch svg {
  position: relative;
}
</style>
