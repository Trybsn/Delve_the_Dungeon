<template>
  <ion-page>
    <ion-content>
      <main class="page menu">
        <div class="scene" aria-hidden="true">
          <CharacterSprite name="knight" :scale="7" />
          <CharacterSprite name="slimeKing" :scale="9" />
        </div>
        <h1>Rogue Game</h1>
        <nav>
          <ion-button v-if="store.canContinue" expand="block" @click="go('/run')">Continue</ion-button>
          <ion-button expand="block" :class="{ quiet: store.canContinue }" @click="go('/new')">New run</ion-button>
          <ion-button expand="block" class="quiet" @click="go('/credits')">Credits</ion-button>
        </nav>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonPage, useIonRouter } from '@ionic/vue';

import CharacterSprite from '@/components/CharacterSprite.vue';
import { useRunStore } from '@/stores/run';

const store = useRunStore();
const router = useIonRouter();
const go = (path: string) => router.push(path);
</script>

<style scoped>
.menu {
  justify-content: flex-end;
  gap: 1.5rem;
}

.scene {
  display: flex;
  flex: 1;
  align-items: flex-end;
  justify-content: space-between;
  margin: -1rem -1rem 0;
  padding: 0 1.5rem 1.25rem;
  background: linear-gradient(var(--wall) 0 calc(100% - 2.75rem), var(--stone) 0 calc(100% - 2.375rem), #2a2446 0);
}

h1 {
  font-size: 4rem;
  line-height: 1;
}

nav {
  display: grid;
  gap: 0.75rem;
}
</style>
