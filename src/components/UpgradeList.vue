<template>
  <!-- Always keeps space for two rows, so that the map doesn't move with the first upgrades. -->
  <div class="upgrades">
    <InfoTip
      v-for="{ id, name, count, texts } in owned"
      :key="id"
      class="upgrade"
      :label="count > 1 ? `${name} ×${count}` : name"
      align="start"
      above
    >
      <PixelSprite :rows="EFFECT_SPRITES[id]" :scale="2" /><template v-if="count > 1">×{{ count }}</template>
      <template #tip>
        <b>{{ name }}</b>
        <span v-for="text in texts" :key="text" class="line">{{ text }}</span>
      </template>
    </InfoTip>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import InfoTip from './InfoTip.vue';
import PixelSprite from './PixelSprite.vue';

import { REWARDS } from '@/content/rewards';
import { UPGRADES } from '@/content/upgrades';
import type { RewardId, RunState, UpgradeId } from '@/engine';
import { describeReward, describeUpgrade } from '@/engine';
import { EFFECT_SPRITES } from '@/sprites/effects';

const { run } = defineProps<{ run: RunState }>();

interface Owned {
  id: UpgradeId | RewardId;
  name: string;
  count: number;
  texts: string[];
}

/** Relics and Special changes come first, because there are few of them and they matter most. */
const owned = computed((): Owned[] => [
  ...[...run.relics, ...run.specialChanges].map((id) => ({
    id,
    name: REWARDS[id].name,
    count: 1,
    texts: [
      ...describeReward(id, run.character.classId).map(({ text }) => text),
      ...(id === 'phoenixFeather' && run.phoenixUsed ? ['Already used'] : []),
    ],
  })),
  ...(Object.entries(run.upgrades) as [UpgradeId, number][]).map(([id, count]) => ({
    id,
    name: UPGRADES[id].name,
    count,
    texts: describeUpgrade(id, run.character.classId).map(({ text }) => text),
  })),
]);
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
