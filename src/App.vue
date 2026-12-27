<template>
  <ion-app>
    <ion-router-outlet />
  </ion-app>
</template>

<script setup lang="ts">
import { App } from '@capacitor/app';
import { IonApp, IonRouterOutlet, useBackButton } from '@ionic/vue';
import { useRouter } from 'vue-router';

const router = useRouter();

// Android's back button. Ionic goes back in the history with priority 0, but the main menu is the first
// screen. Minimising keeps the current run, unlike closing the app.
useBackButton(1, (processNextHandler) => {
  if (router.currentRoute.value.path === '/menu') App.minimizeApp();
  else processNextHandler();
});
</script>
