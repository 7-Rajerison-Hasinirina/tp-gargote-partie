import { createRouter, createWebHistory } from '@ionic/vue-router';

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: () => import('./views/LaokaPage.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});
