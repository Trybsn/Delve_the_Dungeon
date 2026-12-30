<template>
  <!-- A piece of the dungeon: a wall with two torches, and a floor that the content stands on. -->
  <div class="scene dungeon-wall" aria-hidden="true">
    <WallTorch v-for="side in ['left', 'right']" :key="side" :class="side" :floor="floor" />
    <slot />
  </div>
</template>

<script setup lang="ts">
import WallTorch from './WallTorch.vue';

/** The floor of the dungeon. Outside a run, it is the first one. */
const { floor = 1 } = defineProps<{ floor?: number }>();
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
}

.torch {
  top: max(0.75rem, 30% - 2.5rem);
}

.torch.left {
  left: 14%;
}

.torch.right {
  right: 14%;
}
</style>
