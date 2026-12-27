<template>
  <ion-page>
    <ion-content>
      <main class="page">
        <BackButton />
        <h1>Choose your class</h1>
        <ChoiceCard
          v-for="(definition, id) in CLASSES"
          :key="id"
          class="class-card"
          :selected="selected === id"
          @click="selected = id"
        >
          <span class="top">
            <CharacterSprite :name="id" :scale="3" />
            <span>
              <span class="display">{{ definition.name }}</span>
              <span class="stats">
                <span>HP: {{ definition.hp }}</span>
                <span>Attack damage: {{ definition.attack }}</span>
                <span>Block: {{ definition.block }}%</span>
              </span>
            </span>
          </span>
          <span class="special"
            ><b>{{ SPECIALS[definition.special].name }}:</b> {{ SPECIALS[definition.special].description }}</span
          >
        </ChoiceCard>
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
h1 {
  margin-bottom: 1.25rem;
}

.class-card {
  margin-bottom: 0.75rem;
}

.top {
  display: flex;
  gap: 1.25rem;
  align-items: center;
}

.stats {
  display: grid;
}

.special {
  display: block;
  margin-top: 0.75rem;
}

.start {
  margin-top: auto;
}
</style>
