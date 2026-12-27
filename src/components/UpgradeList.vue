<template>
  <!-- Always keeps space for two rows, so that the map doesn't move with the first upgrades. -->
  <div class="upgrades">
    <InfoTip v-for="{ id, name, count } in owned" :key="id" class="upgrade" align="start" above>
      {{ name }}<template v-if="count > 1"> ×{{ count }}</template>
      <template #tip>
        <span v-for="{ text } in describeUpgrade(id)" :key="text" class="line">{{ text }}</span>
      </template>
    </InfoTip>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import InfoTip from './InfoTip.vue';

import { UPGRADES } from '@/content/upgrades';
import type { RunState, UpgradeId } from '@/engine';
import { describeUpgrade } from '@/engine';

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
  column-gap: 1.125rem;
  align-content: start;
  min-height: 4rem;
}

.upgrade :deep(button) {
  min-height: 2rem;
  text-decoration: underline dotted;
  text-underline-offset: 0.25rem;
}

.line {
  display: block;
}
</style>
