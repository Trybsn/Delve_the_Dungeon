<template>
  <ion-page>
    <ion-content>
      <main class="page">
        <BackButton />
        <h1>Credits</h1>
        <p>The code, text, sprites and icons were made for this project with AI tools. The app also uses:</p>
        <dl>
          <template v-for="{ name, use, author, licence } in CREDITS" :key="name">
            <dt>{{ name }}</dt>
            <dd>{{ use }} by {{ author }}, {{ licence }} licence</dd>
          </template>
        </dl>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonPage } from '@ionic/vue';

import BackButton from '@/components/BackButton.vue';
import { CREDITS } from '@/content/credits';
</script>

<style scoped>
h1 {
  margin-bottom: 0.75rem;
}

dt {
  font-size: 1.125rem;
  font-weight: 700;
}

dd {
  margin: 0 0 0.875rem;
  color: var(--bone-dim);
}
</style>
