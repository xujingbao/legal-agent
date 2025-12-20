import { createRouter, createWebHistory } from 'vue-router';
import MainLayout from '../components/MainLayout.vue';
import Chat from '../views/Chat.vue';
import Cases from '../views/Cases.vue';
import CaseDetail from '../views/CaseDetail.vue';
import My from '../views/My.vue';
import Settings from '../views/Settings.vue';
import About from '../views/About.vue';

const routes = [
  {
    path: '/',
    redirect: '/cases'
  },
  {
    path: '/',
    component: MainLayout,
    children: [
      {
        path: 'cases',
        name: 'Cases',
        component: Cases
      },
      {
        path: 'cases/:id',
        name: 'CaseDetail',
        component: CaseDetail,
        props: true
      },
      {
        path: 'my',
        name: 'My',
        component: My
      },
      {
        path: 'settings',
        name: 'Settings',
        component: Settings
      },
      {
        path: 'about',
        name: 'About',
        component: About
      }
    ]
  },
  // 聊天页面保持独立，不显示 TabBar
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
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

export default router;


