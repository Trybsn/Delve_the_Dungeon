<template>
  <svg
    :viewBox="`0 0 9 9`"
    :style="{ width: `${size}rem`, height: `${size}rem` }"
    shape-rendering="crispEdges"
    aria-hidden="true"
  >
    <path :d="path" fill="currentColor" />
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import type { IconName } from '@/sprites/icons';
import { ICONS } from '@/sprites/icons';

const { name, scale = 2 } = defineProps<{ name: IconName; scale?: number }>();

/** One pixel of the icon is `scale` pixels at the normal text size. */
const size = computed(() => (9 * scale) / 16);

const path = computed(() =>
  ICONS[name].flatMap((row, y) => [...row].map((pixel, x) => (pixel === '#' ? `M${x} ${y}h1v1h-1z` : ''))).join(''),
);
</script>

<style scoped>
svg {
  display: block;
  flex: none;
}
</style>
