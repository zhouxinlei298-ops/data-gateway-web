export default {
  path: 'system',
  name: 'System',
  meta: {
    locale: 'menu.system_management',
    requiresAuth: true,
    icon: 'icon-setting',
    iconType: 'iconfont' as const,
  },
  children: [
    {
      path: 'dict-management',
      name: 'DictManagement',
      component: () => import('@/views/system-management/dict-management/index.vue'),
      meta: {
        locale: 'menu.system_management.dict_manage',
        requiresAuth: true,
        roles: ['*'],
        layout: 'baseLayout',
      },
    },
    {
      path: 'cache-management',
      name: 'CacheManagement',
      component: () => import('@/views/system-management/cache-management/index.vue'),
      meta: {
        locale: 'menu.system_management.cache_manage',
        requiresAuth: true,
        roles: ['*'],
        autoHeight: true,
      },
    },
    {
      path: 'tenant-management',
      name: 'TenantManagement',
      component: () => import('@/views/system-management/tenant-management/index.vue'),
      meta: {
        locale: 'menu.system_management.tenant_management',
        requiresAuth: true,
        roles: ['admin'],
        masterTenantOnly: true,
      },
    },
    {
      path: 'tenant-signature-management',
      name: 'TenantSignatureManagement',
      component: () => import('@/views/system-management/tenant-signature-management/index.vue'),
      meta: {
        locale: 'menu.system_management.tenant_signature',
        requiresAuth: true,
        roles: ['admin'],
      },
    },
    {
      path: 'history-data-management',
      name: 'HistoryDataManagement',
      component: () => import('@/views/system-management/history-data-management/index.vue'),
      meta: {
        locale: 'menu.system_management.history_data_management',
        requiresAuth: true,
        roles: ['*'],
        autoHeight: true,
      },
    },
  ],
};
