<template>
  <button class="tile card" :class="{ selected }" type="button" :aria-pressed="selected" :disabled="disabled">
    <slot />
  </button>
</template>

<script setup lang="ts">
defineProps<{ selected: boolean; disabled?: boolean }>();
</script>

<style scoped>
.card {
  display: block;
  width: 100%;
  min-height: 4rem;
  padding: 0.875rem 1rem;
}

.card.selected {
  background: #5a4a35;
  box-shadow: inset 0 0 0 0.25rem var(--torch);
}

.card:disabled {
  color: var(--bone-dim);
  background: var(--wall);
  box-shadow: none;
}
</style>
