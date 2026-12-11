import { createRouter, createWebHistory } from 'vue-router';
import { ADMIN_TOKEN_KEY } from '@/api/adminHttp';

const router = createRouter({
  history: createWebHistory('/admin'),
  routes: [
    {
      path: '/login',
      name: 'AdminLogin',
      component: () => import('@/views/AdminLoginView.vue'),
      meta: { adminPublic: true, title: '超管登录' },
    },
    {
      path: '/',
      component: () => import('@/views/AdminLayout.vue'),
      redirect: '/dashboard',
      children: [
        {
          path: 'dashboard',
          name: 'AdminDashboard',
          component: () => import('@/views/AdminDashboardView.vue'),
          meta: { title: '工作台总览' },
        },
        {
          path: 'users',
          name: 'AdminUsers',
          component: () => import('@/views/AdminUsersView.vue'),
          meta: { title: '用户与全账号数据' },
        },
        {
          path: 'users/:id',
          name: 'AdminUserDetail',
          component: () => import('@/views/AdminUserDetailView.vue'),
          meta: { title: '账号数据详情' },
        },
        {
          path: 'sessions',
          name: 'AdminSessions',
          component: () => import('@/views/AdminSessionsView.vue'),
          meta: { title: '设备与会话管控' },
        },
        {
          path: 'ledger',
          name: 'AdminLedger',
          component: () => import('@/views/AdminLedgerView.vue'),
          meta: { title: '全局账务与订单' },
        },
        {
          path: 'storage',
          name: 'AdminStorage',
          component: () => import('@/views/AdminStorageView.vue'),
          meta: { title: '图片与存储空间' },
        },
        {
          path: 'settings',
          name: 'AdminSettings',
          component: () => import('@/views/AdminSettingsView.vue'),
          meta: { title: '系统配置与审计' },
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/dashboard',
    },
  ],
  scrollBehavior() {
    return { top: 0 };
  },
});

router.beforeEach((to) => {
  if (to.meta.title) {
    document.title = `${to.meta.title} · 晴记超管控制台`;
  }
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  if (!to.meta.adminPublic && !token) {
    return { path: '/login', query: { redirect: to.fullPath } };
  }
  return true;
});

export default router;
