export default {
  path: 'user',
  name: 'user',
  component: () => import('@/views/user/index.vue'),
  meta: {
    locale: 'menu.user',
    icon: 'icon-user-center',
    iconType: 'iconfont' as const,
    requiresAuth: true,
  },
  children: [
    {
      path: 'setting',
      name: 'setting',
      component: () => import('@/views/user/setting/index.vue'),
      meta: {
        locale: 'menu.user.setting',
        requiresAuth: true,
        roles: ['*'],
        autoHeight: true,
      },
    },
  ],
};
