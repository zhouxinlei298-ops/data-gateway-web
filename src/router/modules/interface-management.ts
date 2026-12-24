export default {
  path: 'interface',
  name: 'UserCenter',
  component: () => import('@/views/interface-management/index.vue'),
  meta: {
    locale: 'menu.api_management',
    requiresAuth: true,
    icon: 'icon-api-management',
    iconType: 'iconfont' as const,
  },
  children: [
    {
      path: 'model',
      name: 'ModelManagement',
      component: () => import('@/views/interface-management/model-list/index.vue'),
      meta: {
        locale: 'menu.api_management.api_model_manage',
        requiresAuth: true,
        roles: ['*'],
        autoHeight: true,
      },
    },
    {
      path: 'api-list',
      name: 'ApiManagement',
      component: () => import('@/views/interface-management/api-list/index.vue'),
      meta: {
        locale: 'menu.api_management.api_manage',
        requiresAuth: true,
        roles: ['*'],
      },
    },
  ],
};
