<template>
  <span class="effects">
    <span v-for="{ text, tone } in parts" :key="text" :class="tone">{{ text }}</span>
  </span>
</template>

<script setup lang="ts">
import type { TextPart } from '@/engine';

defineProps<{ parts: TextPart[] }>();
</script>

<style scoped>
.effects {
  display: flex;
  flex-wrap: wrap;
  column-gap: 1rem;
}
</style>
