<template>
  <section class="map-phase">
    <h2>{{ run.visited.length === 0 ? `Floor ${run.floor}: choose where to start` : 'Choose the next chamber' }}</h2>
    <MapView :run="run" @choose="$emit('choose', { type: 'enterChamber', chamberId: $event })" />
    <UpgradeList :run="run" />
  </section>
</template>

<script setup lang="ts">
import MapView from '@/components/MapView.vue';
import UpgradeList from '@/components/UpgradeList.vue';
import type { Choice, RunState } from '@/engine';

defineProps<{ run: RunState }>();
defineEmits<{ choose: [choice: Choice] }>();
</script>

<style scoped>
.map-phase {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.5rem;
}
</style>
