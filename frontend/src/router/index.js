import { createRouter, createWebHistory } from 'vue-router';
import Chat from '../views/Chat.vue';
import Cases from '../views/Cases.vue';
import CaseDetail from '../views/CaseDetail.vue';

const routes = [
  {
    path: '/',
    redirect: '/chat'
  },
  {
    path: '/chat',
    name: 'Chat',
    component: Chat
  },
  {
    path: '/chat/:caseId',
    name: 'ChatWithCase',
    component: Chat,
    props: true
  },
  {
    path: '/cases',
    name: 'Cases',
    component: Cases
  },
  {
    path: '/cases/:id',
    name: 'CaseDetail',
    component: CaseDetail,
    props: true
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

export default router;

