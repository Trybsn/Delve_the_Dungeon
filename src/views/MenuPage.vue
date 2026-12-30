<template>
  <ion-page>
    <ion-content>
      <main class="page menu">
        <WallScene class="menu-scene">
          <CharacterSprite name="knight" :scale="3" />
          <CharacterSprite name="slimeKing" :scale="3" />
        </WallScene>
        <h1>Delve the Dungeon</h1>
        <p v-if="store.isSaveDamaged" class="notice" role="status">
          Your saved run can't be continued. It is damaged, or from another version of the game.
        </p>
        <nav>
          <ion-button v-if="isUpdateReady" expand="block" class="quiet" @click="update">Update the game</ion-button>
          <ion-button v-if="store.canContinue" expand="block" @click="go('/run')">Continue</ion-button>
          <ion-button expand="block" :class="{ quiet: store.canContinue }" @click="go('/new')">New run</ion-button>
          <div class="pair">
            <ion-button expand="block" class="quiet" @click="go('/results')">Best results</ion-button>
            <ion-button expand="block" class="quiet" @click="go('/credits')">Credits</ion-button>
          </div>
        </nav>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonPage, useIonRouter } from '@ionic/vue';

import CharacterSprite from '@/components/CharacterSprite.vue';
import WallScene from '@/components/WallScene.vue';
import { useAppUpdate } from '@/composables/useAppUpdate';
import { useRunStore } from '@/stores/run';

const store = useRunStore();
const { isUpdateReady, update } = useAppUpdate();
const router = useIonRouter();
const go = (path: string) => router.push(path);
</script>

<style scoped>
.menu {
  justify-content: flex-end;
  gap: 1.5rem;
}

.menu-scene {
  flex: 1;
  justify-content: space-between;
  margin: -1rem -1rem 0;
}

h1 {
  font-size: 4rem;
  line-height: 1;
}

nav {
  display: grid;
  gap: 0.75rem;
}

.pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}
</style>
