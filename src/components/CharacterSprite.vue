<template>
  <PixelSprite :rows="CHARACTER_SPRITES[name]" :scale="scale" :crop="portrait ? [8, 1, 16, 16] : undefined" />
</template>

<script setup lang="ts">
import PixelSprite from './PixelSprite.vue';

import type { ClassId, EnemyId } from '@/engine';
import { CHARACTER_SPRITES } from '@/sprites/characters';

defineProps<{
  name: ClassId | EnemyId;
  /** See PixelSprite. */
  scale?: number;
  /** Shows only the head of a class. */
  portrait?: boolean;
}>();
</script>
