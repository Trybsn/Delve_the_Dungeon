<template>
  <!-- Ionic closes it with Android's back button, and with the Escape key. -->
  <ion-modal class="map-modal" :is-open="open" @did-dismiss="$emit('close')">
    <section class="map-look">
      <header>
        <h2>Map of floor {{ run.floor }}</h2>
        <button class="tile close" type="button" @click="$emit('close')">Close</button>
      </header>
      <p>{{ hint }}</p>
      <MapView :run="run" />
      <UpgradeList :run="run" />
    </section>
  </ion-modal>
</template>

<script setup lang="ts">
import { IonModal } from '@ionic/vue';
import { computed } from 'vue';

import MapView from '@/components/MapView.vue';
import UpgradeList from '@/components/UpgradeList.vue';
import type { RunState } from '@/engine';

const { run } = defineProps<{ run: RunState; open: boolean }>();
defineEmits<{ close: [] }>();

const hint = computed(() =>
  run.phase.type === 'upgrade'
    ? 'You can only look for now. Choose an upgrade to move on.'
    : 'You can only look for now. Finish this chamber to move on.',
);
</script>

<style scoped>
/* As large as the game itself. */
.map-modal {
  --width: min(100%, 40rem);
  --height: 100%;
  --border-radius: 0;
  --background: var(--cellar);
  --box-shadow: none;
}

.map-look {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  height: 100%;
  padding: calc(0.5rem + var(--ion-safe-area-top, 0px)) 1rem calc(1rem + var(--ion-safe-area-bottom, 0px));
}

header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.close {
  min-height: 3rem;
  padding: 0.5rem 1rem;
}
</style>
