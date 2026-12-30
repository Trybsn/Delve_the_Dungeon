<template>
  <ion-app>
    <!-- Without animation: at the end of it, Firefox shows the old screen again for a moment if the mouse moves. -->
    <ion-router-outlet :animated="false" />
    <component :is="DevMenu" v-if="DevMenu" />
  </ion-app>
</template>

<script setup lang="ts">
import { App } from '@capacitor/app';
import { IonApp, IonRouterOutlet, useBackButton } from '@ionic/vue';
import { defineAsyncComponent } from 'vue';
import { useRouter } from 'vue-router';

/** Only with `npm run dev`. The build removes this line and everything in src/dev. */
const DevMenu = import.meta.env.DEV ? defineAsyncComponent(() => import('./dev/DevMenu.vue')) : null;

const router = useRouter();

// Android's back button. Ionic goes back in the history with priority 0, but the main menu is the first
// screen. Minimising keeps the current run, unlike closing the app.
useBackButton(1, (processNextHandler) => {
  if (router.currentRoute.value.path === '/menu') App.minimizeApp();
  else processNextHandler();
});
</script>
