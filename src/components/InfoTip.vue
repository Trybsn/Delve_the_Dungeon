<template>
  <!-- The bubble is placed inside the closest positioned parent, which keeps it on the screen. -->
  <span ref="root" class="info-tip" @pointerenter="onEnter" @pointerleave="hovered = false">
    <button
      type="button"
      :aria-label="label"
      :aria-expanded="open"
      :aria-describedby="open ? id : undefined"
      @click="pinned = !pinned"
    >
      <slot />
    </button>
    <span v-if="open" :id="id" class="bubble" :class="[align, { above }]" role="tooltip">
      <slot name="tip">{{ text }}</slot>
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue';

defineProps<{
  /** The slot "tip" can be used instead. */
  text?: string;
  align: 'start' | 'end';
  above?: boolean;
  /** For screen readers, when the button has no text. */
  label?: string;
}>();

const id = useId();
const root = ref<HTMLElement | null>(null);
/** A mouse shows the tip by pointing at it. A tap or a key press keeps it open until the next one. */
const hovered = ref(false);
const pinned = ref(false);
const open = computed(() => hovered.value || pinned.value);

function onEnter(event: PointerEvent): void {
  hovered.value = event.pointerType === 'mouse';
}

function closeFromOutside(event: Event): void {
  const outside = event.type === 'pointerdown' && !root.value?.contains(event.target as Node);
  const escape = event instanceof KeyboardEvent && event.key === 'Escape';
  if (outside || escape) pinned.value = false;
}

onMounted(() => {
  document.addEventListener('pointerdown', closeFromOutside);
  document.addEventListener('keydown', closeFromOutside);
});
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', closeFromOutside);
  document.removeEventListener('keydown', closeFromOutside);
});
</script>

<style scoped>
button {
  padding: 0;
}

.bubble {
  position: absolute;
  top: calc(100% + 0.375rem);
  z-index: 10;
  width: max-content;
  max-width: 15rem;
  padding: 0.625rem 0.75rem;
  white-space: normal;
  color: #211c38;
  background: var(--bone);
  box-shadow: 0 0.25rem 0 rgb(0 0 0 / 40%);
  pointer-events: none;
}

.above {
  top: auto;
  bottom: calc(100% + 0.375rem);
}

.start {
  left: 0;
  max-width: min(15rem, 100%);
}

.end {
  right: 0;
}
</style>
