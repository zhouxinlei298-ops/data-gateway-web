export default {
  path: '/',
  name: 'homeRoot',
  component: () => import('@/views/home/index.vue'),
  redirect: { name: 'Welcome' },
  meta: {
    locale: 'menu.home',
    requiresAuth: true,
    icon: 'icon-home',
    iconType: 'iconfont' as const,
    roles: ['*'],
  },
  children: [
    {
      path: 'welcome',
      name: 'Welcome',
      component: () => import('@/views/welcome/index.vue'),
      meta: {
        layout: 'baseLayout',
        locale: 'menu.welcome',
        requiresAuth: true,
        roles: ['*'],
      },
    },
    {
      path: 'dashboard',
      name: 'Dashboard',
      component: () => import('@/views/dashboard/index.vue'),
      meta: {
        layout: 'baseLayout',
        locale: 'menu.dashboard',
        requiresAuth: true,
        roles: ['*'],
      },
    },
  ],
};
