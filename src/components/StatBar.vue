<template>
  <div class="stat-bar" :style="{ '--bar': color }">
    <span class="text"
      >{{ label }} <b>{{ value }}/{{ max }}</b></span
    >
    <div class="track"><div class="fill" :style="{ width: `${(value / max) * 100}%` }" /></div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ label: string; value: number; max: number; color: string }>();
</script>

<style scoped>
.text {
  font-variant-numeric: tabular-nums;
}

.track {
  height: 0.75rem;
  background: var(--shade);
  border: 0.125rem solid var(--stone-light);
}

.fill {
  height: 100%;
  background: var(--bar);
  box-shadow: inset 0 -0.1875rem 0 rgb(0 0 0 / 25%);
  transition: width 200ms steps(6);
}
</style>
