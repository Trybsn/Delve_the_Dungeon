<template>
  <ion-page>
    <ion-content>
      <main class="page">
        <header>
          <BackButton />
          <h1>Choose your class</h1>
        </header>
        <ChoiceCard
          v-for="(definition, id) in CLASSES"
          :key="id"
          class="class-card"
          :selected="selected === id"
          @click="selected = id"
        >
          <CharacterSprite :name="id" />
          <span>
            <span class="display">{{ definition.name }}</span>
            <span class="stats">
              <span>HP: {{ definition.hp }}</span>
              <span>Block: {{ definition.block }}%</span>
              <span>Attack damage: {{ definition.attack }}</span>
            </span>
          </span>
        </ChoiceCard>
        <!-- All of them share one place, so that the page keeps its height when another class is selected. -->
        <div class="specials" aria-live="polite">
          <p v-for="(definition, id) in CLASSES" :key="id" :class="{ shown: selected === id }">
            <b>{{ SPECIALS[definition.special].name }}</b><br />{{ SPECIALS[definition.special].description }}
          </p>
        </div>
        <ion-button class="start" expand="block" @click="start">Start as {{ CLASSES[selected].name }}</ion-button>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { alertController, IonButton, IonContent, IonPage, useIonRouter } from '@ionic/vue';
import { ref } from 'vue';

import BackButton from '@/components/BackButton.vue';
import CharacterSprite from '@/components/CharacterSprite.vue';
import ChoiceCard from '@/components/ChoiceCard.vue';
import { CLASSES, SPECIALS } from '@/content/classes';
import type { ClassId } from '@/engine';
import { useRunStore } from '@/stores/run';

const store = useRunStore();
const router = useIonRouter();
const selected = ref<ClassId>('knight');

async function start(): Promise<void> {
  if (store.canContinue && !(await confirmReplacing())) return;
  store.start(selected.value);
  router.navigate('/run', 'root', 'replace');
}

async function confirmReplacing(): Promise<boolean> {
  const alert = await alertController.create({
    header: 'Replace your current run?',
    message: 'Starting a new run ends the one you can continue now.',
    buttons: [
      { text: 'Keep it', role: 'cancel' },
      { text: 'Start new run', role: 'replace' },
    ],
  });
  await alert.present();
  return (await alert.onDidDismiss()).role === 'replace';
}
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

.class-card {
  --pixel: 0.125rem;

  display: flex;
  gap: 1.25rem;
  align-items: center;
}

/* Tall phones have space for larger pictures. */
@media (min-height: 800px) {
  .class-card {
    --pixel: 0.1875rem;
  }
}

.stats {
  display: flex;
  flex-wrap: wrap;
  column-gap: 1.25rem;
}

.specials {
  display: grid;
}

.specials p {
  grid-area: 1 / 1;
  visibility: hidden;
}

.specials .shown {
  visibility: visible;
}

.start {
  margin-top: auto;
}

@media (max-height: 700px) {
  main {
    gap: 0.5rem;
  }

  .class-card {
    padding-block: 0.625rem;
  }
}
</style>
