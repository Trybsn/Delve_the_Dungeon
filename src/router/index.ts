import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';

import MenuPage from '../views/MenuPage.vue';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/menu',
  },
  {
    path: '/menu',
    name: 'Menu',
    component: MenuPage,
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

export default router;
