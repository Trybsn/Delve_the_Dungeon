<template>
  <svg :viewBox="viewBox" :style="{ width, height }" shape-rendering="crispEdges" aria-hidden="true">
    <path v-for="(d, color) in paths" :key="color" :d="d" :fill="PALETTE[color]" />
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import { PALETTE } from '@/sprites/palette';

const { rows, scale, crop } = defineProps<{
  rows: string[];
  /** One pixel of the sprite is `scale` pixels at the normal text size. Without it, `--pixel` is used. */
  scale?: number;
  /** Shows only a part of the sprite: x, y, width and height. */
  crop?: [number, number, number, number];
}>();

const area = computed(() => crop ?? [0, 0, rows[0].length, rows.length]);
const viewBox = computed(() => area.value.join(' '));
const pixel = computed(() => (scale ? `${scale / 16}rem` : 'var(--pixel)'));
const width = computed(() => `calc(${area.value[2]} * ${pixel.value})`);
const height = computed(() => `calc(${area.value[3]} * ${pixel.value})`);

/** One path for each colour, made of horizontal strips, which keeps the drawing small. */
const paths = computed(() => {
  const result: Record<string, string> = {};
  rows.forEach((row, y) => {
    for (const { 0: strip, index: x } of row.matchAll(/([^.])\1*/g)) {
      const color = strip[0];
      result[color] = `${result[color] ?? ''}M${x} ${y}h${strip.length}v1h-${strip.length}z`;
    }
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
