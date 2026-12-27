<template>
  <!-- Always keeps space for two rows, so that the map doesn't move with the first upgrades. -->
  <div class="upgrades">
    <InfoTip
      v-for="{ id, name, count } in owned"
      :key="id"
      class="upgrade"
      :label="count > 1 ? `${name} ×${count}` : name"
      align="start"
      above
    >
      <PixelSprite :rows="EFFECT_SPRITES[id]" :scale="2" /><template v-if="count > 1">×{{ count }}</template>
      <template #tip>
        <b>{{ name }}</b>
        <span v-for="{ text } in describeUpgrade(id)" :key="text" class="line">{{ text }}</span>
      </template>
    </InfoTip>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import InfoTip from './InfoTip.vue';
import PixelSprite from './PixelSprite.vue';

import { UPGRADES } from '@/content/upgrades';
import type { RunState, UpgradeId } from '@/engine';
import { describeUpgrade } from '@/engine';
import { EFFECT_SPRITES } from '@/sprites/effects';

const { run } = defineProps<{ run: RunState }>();

const owned = computed(() =>
  (Object.entries(run.upgrades) as [UpgradeId, number][]).map(([id, count]) => ({
    id,
    count,
    name: UPGRADES[id].name,
  })),
);
</script>

<style scoped>
.upgrades {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  column-gap: 0.625rem;
  align-content: start;
  min-height: 4rem;
}

.upgrade :deep(button) {
  display: flex;
  gap: 0.125rem;
  align-items: center;
  min-width: 2rem;
  height: 2rem;
}

.line {
  display: block;
}
</style>
