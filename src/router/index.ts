import { alertController, modalController } from '@ionic/vue';
import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';

import { useRunStore } from '../stores/run';
import ClassPage from '../views/ClassPage.vue';
import CreditsPage from '../views/CreditsPage.vue';
import MenuPage from '../views/MenuPage.vue';
import ResultsPage from '../views/ResultsPage.vue';
import RunPage from '../views/RunPage.vue';

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/menu' },
  { path: '/menu', component: MenuPage },
  { path: '/new', component: ClassPage },
  // Every phase of a run has the same address, so going back can't return to an earlier choice.
  { path: '/run', component: RunPage },
  { path: '/results', component: ResultsPage },
  { path: '/credits', component: CreditsPage },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

async function confirmLeaving(): Promise<boolean> {
  const alert = await alertController.create({
    header: 'Leave this run?',
    message: 'You can continue it from the main menu. If you close the game during a fight, that fight starts again.',
    buttons: [
      { text: 'Stay', role: 'cancel' },
      { text: 'Leave', role: 'leave' },
    ],
  });
  await alert.present();
  const { role } = await alert.onDidDismiss();
  return role === 'leave';
}

let asking = false;

router.beforeEach(async (to, from) => {
  const store = useRunStore();
  if (to.path === '/run' && !store.run) return '/menu';
  if (from.path === '/run' && to.path !== '/run' && store.canContinue) {
    if (asking) return false;
    // Going back from the map only closes it.
    if (await modalController.getTop()) {
      await modalController.dismiss();
      return false;
    }
    asking = true;
    const leave = await confirmLeaving();
    asking = false;
    return leave;
  }
  return true;
});

export default router;
