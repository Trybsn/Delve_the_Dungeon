<template>
  <ion-page>
    <ion-content>
      <main class="page">
        <header>
          <BackButton />
          <h1>Best results</h1>
        </header>
        <section v-for="{ id, name, wins, furthest } in results" :key="id" class="tile result">
          <CharacterSprite :name="id" />
          <div>
            <h2>{{ name }}</h2>
            <p>Wins: {{ wins }}</p>
            <p>{{ furthest }}</p>
          </div>
        </section>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonPage } from '@ionic/vue';
import { computed } from 'vue';

import BackButton from '@/components/BackButton.vue';
import CharacterSprite from '@/components/CharacterSprite.vue';
import { CLASSES } from '@/content/classes';
import { RULES } from '@/content/rules';
import type { ClassId } from '@/engine';
import { useResultsStore } from '@/stores/results';

const store = useResultsStore();

const results = computed(() =>
  (Object.keys(CLASSES) as ClassId[]).map((id) => {
    const { wins, floor, chamber } = store.best[id];
    const place = chamber > RULES.mapRows ? 'boss' : `chamber ${chamber}`;
    const furthest = floor === 0 ? 'Not played yet' : `Furthest: floor ${floor}, ${place}`;
    return { id, name: CLASSES[id].name, wins, furthest };
  }),
);
</script>

<style scoped>
main {
  gap: 0.75rem;
}

header {
  display: flex;
  gap: 1rem;
  align-items: center;
}

header :deep(.back) {
  margin: 0;
}

.result {
  --pixel: 0.1875rem;

  display: flex;
  gap: 1.25rem;
  align-items: center;
  padding: 0.875rem 1rem;
  font-size: 1.125rem;
}
</style>
