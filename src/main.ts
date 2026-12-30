import { IonicVue } from '@ionic/vue';
import { createPinia } from 'pinia';
import { createApp } from 'vue';

import App from './App.vue';
import { startOfflineUse } from './composables/useAppUpdate';
import router from './router';
import { useResultsStore } from './stores/results';
import { useRunStore } from './stores/run';

/* Core CSS required for Ionic components to work properly */
import '@ionic/vue/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/vue/css/normalize.css';
import '@ionic/vue/css/structure.css';
import '@ionic/vue/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/vue/css/padding.css';
import '@ionic/vue/css/float-elements.css';
import '@ionic/vue/css/text-alignment.css';
import '@ionic/vue/css/text-transformation.css';
import '@ionic/vue/css/flex-utils.css';
import '@ionic/vue/css/display.css';

/* The game is always dark. */
import '@ionic/vue/css/palettes/dark.always.css';

import '@fontsource/chakra-petch/latin-500.css';
import '@fontsource/chakra-petch/latin-700.css';
import '@fontsource/jersey-10/latin-400.css';

/* Theme variables */
import './theme/variables.css';
import './theme/floors.css';

async function start(): Promise<void> {
  const app = createApp(App).use(createPinia()).use(IonicVue, { mode: 'md' });
  // The router starts with the address, and needs to know if there is a run to continue.
  await Promise.all([useRunStore().load(), useResultsStore().load()]);
  app.use(router);
  await router.isReady();
  app.mount('#app');
}

void start();
startOfflineUse();
