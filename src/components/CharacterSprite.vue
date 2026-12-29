<template>
  <PixelSprite :rows="head ?? CHARACTER_SPRITES[name]" :scale="scale" :crop="crop" />
</template>

<script setup lang="ts">
import { computed } from 'vue';

import PixelSprite from './PixelSprite.vue';

import type { ClassId, EnemyId } from '@/engine';
import { CHARACTER_SPRITES, PORTRAITS } from '@/sprites/characters';

const { name, scale, portrait } = defineProps<{
  name: ClassId | EnemyId;
  /** See PixelSprite. */
  scale?: number;
  /** Shows only the head of a class. */
  portrait?: boolean;
}>();

const head = computed(() => (portrait ? PORTRAITS[name] : undefined));
const crop = computed<[number, number, number, number] | undefined>(() =>
  portrait && !head.value ? [8, 1, 16, 16] : undefined,
);
</script>
