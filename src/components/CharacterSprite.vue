<template>
  <svg viewBox="0 0 16 16" :style="{ width: size, height: size }" shape-rendering="crispEdges" aria-hidden="true">
    <path v-for="(d, color) in paths" :key="color" :d="d" :fill="PALETTE[color]" />
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import type { ClassId, EnemyId } from '@/engine';
import { CHARACTER_SPRITES } from '@/sprites/characters';
import { PALETTE } from '@/sprites/palette';

const { name, scale } = defineProps<{
  name: ClassId | EnemyId;
  /** Without it, the sprite fills its parent. */
  scale?: number;
}>();

const size = computed(() => (scale ? `${scale}rem` : '100%'));

/** One path for each colour, which keeps the number of elements small. */
const paths = computed(() => {
  const result: Record<string, string> = {};
  CHARACTER_SPRITES[name].forEach((half, y) => {
    const row = half + [...half].reverse().join('');
    [...row].forEach((color, x) => {
      if (color !== '.') result[color] = `${result[color] ?? ''}M${x} ${y}h1v1h-1z`;
    });
  });
  return result;
});
</script>

<style scoped>
svg {
  display: block;
  flex: none;
}
</style>
