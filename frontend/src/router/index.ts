import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router';

const router = createRouter({
  history: import.meta.env.VITE_HASH_ROUTER === 'true' ? createWebHashHistory() : createWebHistory(),
  routes: [
    {
      path: '/',
      redirect: '/calendar',
    },
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/LoginView.vue'),
      meta: { public: true },
    },
    {
      path: '/s/:shareToken',
      name: 'PublicSchedule',
      component: () => import('@/views/PublicScheduleView.vue'),
      meta: { public: true },
    },
    {
      path: '/calendar',
      name: 'Calendar',
      component: () => import('@/views/CalendarView.vue'),
      meta: { showTabbar: true },
    },
    {
      path: '/orders',
      name: 'Orders',
      component: () => import('@/views/OrdersView.vue'),
      meta: { showTabbar: true },
    },
    {
      path: '/orders/new',
      name: 'OrderNew',
      component: () => import('@/views/OrderFormView.vue'),
    },
    {
      path: '/orders/:id',
      name: 'OrderDetail',
      component: () => import('@/views/OrderDetailView.vue'),
    },
    {
      path: '/orders/:id/edit',
      name: 'OrderEdit',
      component: () => import('@/views/OrderFormView.vue'),
    },
    {
      path: '/finance',
      name: 'Finance',
      component: () => import('@/views/FinanceView.vue'),
      meta: { showTabbar: true },
    },
    {
      path: '/profile',
      name: 'Profile',
      component: () => import('@/views/ProfileView.vue'),
      meta: { showTabbar: true },
    },
    {
      path: '/profile/packages',
      name: 'Packages',
      component: () => import('@/views/PackagesView.vue'),
    },
    // Super Admin Console (shadcn/ui desktop dashboard)
    {
      path: '/admin/login',
      name: 'AdminLogin',
      component: () => import('@/views/admin/AdminLoginView.vue'),
      meta: { public: true, admin: true, adminPublic: true },
    },
    {
      path: '/admin',
      component: () => import('@/views/admin/AdminLayout.vue'),
      redirect: '/admin/dashboard',
      meta: { public: true, admin: true },
      children: [
        {
          path: 'dashboard',
          name: 'AdminDashboard',
          component: () => import('@/views/admin/AdminDashboardView.vue'),
          meta: { public: true, admin: true, title: '工作台总览' },
        },
        {
          path: 'users',
          name: 'AdminUsers',
          component: () => import('@/views/admin/AdminUsersView.vue'),
          meta: { public: true, admin: true, title: '用户与全账号数据' },
        },
        {
          path: 'users/:id',
          name: 'AdminUserDetail',
          component: () => import('@/views/admin/AdminUserDetailView.vue'),
          meta: { public: true, admin: true, title: '账号数据详情' },
        },
        {
          path: 'sessions',
          name: 'AdminSessions',
          component: () => import('@/views/admin/AdminSessionsView.vue'),
          meta: { public: true, admin: true, title: '设备与会话管控' },
        },
        {
          path: 'ledger',
          name: 'AdminLedger',
          component: () => import('@/views/admin/AdminLedgerView.vue'),
          meta: { public: true, admin: true, title: '全局账务与订单' },
        },
        {
          path: 'storage',
          name: 'AdminStorage',
          component: () => import('@/views/admin/AdminStorageView.vue'),
          meta: { public: true, admin: true, title: '图片与存储空间' },
        },
        {
          path: 'settings',
          name: 'AdminSettings',
          component: () => import('@/views/admin/AdminSettingsView.vue'),
          meta: { public: true, admin: true, title: '系统配置与审计' },
        },
      ],
    },
  ],
  scrollBehavior() {
    return { top: 0 };
  },
});

router.beforeEach((to) => {
  // Super Admin routes use isolated qj_admin_token
  if (to.path.startsWith('/admin')) {
    const adminToken = localStorage.getItem('qj_admin_token');
    if (!to.meta.adminPublic && !adminToken) {
      return { path: '/admin/login', query: { redirect: to.fullPath } };
    }
    return true;
  }

  const token = localStorage.getItem('ms_access_token');
  if (!to.meta.public && !token) {
    return { path: '/login', query: { redirect: to.fullPath } };
  }
  if (to.path === '/login' && token) {
    return { path: '/calendar' };
  }
  return true;
});

export default router;
