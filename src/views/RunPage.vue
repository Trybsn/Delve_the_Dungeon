<template>
  <ion-page>
    <ion-content>
      <!-- Capture runs before the buttons, so the tap that starts a turn doesn't also skip it. -->
      <main v-if="run" class="page run" @click.capture="playback.skip">
        <template v-if="run.phase.type === 'victory' || run.phase.type === 'defeat'">
          <EndPhase :run="run" :cause="defeatCause" @new-run="leaveTo('/new')" @menu="leaveTo('/menu')" />
        </template>
        <template v-else>
          <RunHeader
            :run="run"
            :compact="run.phase.type === 'fight'"
            :has-map="hasMap"
            @map="mapOpen = true"
            @leave="leaveTo('/menu')"
          />
          <div v-if="run.phase.type !== 'fight'" class="result" role="status">
            <EffectText v-if="result.length > 0" :parts="result" />
          </div>
          <MapPhase v-if="run.phase.type === 'map'" :run="run" @choose="choose" />
          <FightPhase
            v-else-if="run.phase.type === 'fight'"
            :run="run"
            :fight="run.phase.fight"
            :locked="playback.playing.value"
            :effects="playback.effects"
            :message="turnMessage"
            @choose="choose"
          />
          <EventPhase
            v-else-if="run.phase.type === 'event'"
            :run="run"
            :event-id="run.phase.eventId"
            @choose="choose"
          />
          <!-- The key clears the selection when one offer follows another. -->
          <OfferPhase
            v-else-if="run.phase.type === 'upgrade' || run.phase.type === 'reward'"
            :key="run.rng.position"
            :run="run"
            :phase="run.phase"
            @choose="choose"
          />
          <MapModal :run="run" :open="mapOpen && hasMap" @close="mapOpen = false" />
        </template>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonPage, onIonViewWillEnter, onIonViewWillLeave, useIonRouter } from '@ionic/vue';
import { computed, ref, watch, watchEffect } from 'vue';

import EndPhase from './run/EndPhase.vue';
import EventPhase from './run/EventPhase.vue';
import FightPhase from './run/FightPhase.vue';
import MapModal from './run/MapModal.vue';
import MapPhase from './run/MapPhase.vue';
import { describeDefeat, describeResult, describeTurn } from './run/narrate';
import OfferPhase from './run/OfferPhase.vue';

import EffectText from '@/components/EffectText.vue';
import RunHeader from '@/components/RunHeader.vue';
import { useFightPlayback } from '@/composables/useFightPlayback';
import type { Choice, TextPart } from '@/engine';
import { useRunStore } from '@/stores/run';

const store = useRunStore();
const router = useIonRouter();
const playback = useFightPlayback();
const turnMessage = ref('');
const result = ref<TextPart[]>([]);
const defeatCause = ref('');
const mapOpen = ref(false);

/** While a turn is playing, the screen shows the state at that moment instead of the final one. */
const run = computed(() => playback.run.value ?? store.run);
/** Between chambers, the map is the screen itself. After a boss, the next floor has a new one. */
const hasMap = computed(() => ['fight', 'event', 'upgrade'].includes(run.value?.phase.type ?? ''));

/** The look of the floor is on the root element, because the map and the alerts are outside this page. */
const isShown = ref(false);
onIonViewWillEnter(() => (isShown.value = true));
onIonViewWillLeave(() => (isShown.value = false));
watchEffect(() => {
  document.documentElement.dataset.floor = String((isShown.value && run.value?.floor) || 1);
});

async function choose(choice: Choice): Promise<void> {
  const before = store.run;
  if (!before || playback.playing.value) return;
  const events = store.choose(choice);
  if (store.run?.phase.type === 'defeat') defeatCause.value = describeDefeat(before);
  if (before.phase.type !== 'fight') {
    result.value = describeResult(events);
    turnMessage.value = '';
    return;
  }
  const { enemyId } = before.phase.fight;
  turnMessage.value = describeTurn(events, enemyId);
  await playback.play(before, events);
  if (store.run?.phase.type !== 'fight') result.value = describeResult(events, enemyId);
}

/** The router asks for confirmation if the run isn't over. */
function leaveTo(path: string): void {
  router.navigate(path, 'root', 'replace');
}

// Ionic can keep this page alive between runs, so a new run must not start with old messages.
watch(
  () => store.run?.rng.seed,
  () => {
    mapOpen.value = false;
    turnMessage.value = '';
    result.value = [];
  },
);
</script>

<style scoped>
.run {
  gap: 0.75rem;
  padding-top: calc(0.25rem + var(--ion-safe-area-top, 0px));
}

/* Keeps its space when it is empty, so that the map is always in the same place. */
.result {
  height: 1.5rem;
  font-size: 1.125rem;
  line-height: 1.5rem;
}
</style>
