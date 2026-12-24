export default {
  path: 'application',
  name: 'application',
  component: () => import('@/views/application-management/index.vue'),
  meta: {
    locale: 'menu.application_management',
    requiresAuth: true,
    icon: 'icon-application-management',
    iconType: 'iconfont' as const,
  },
  children: [
    {
      path: 'application-management',
      name: 'ApplicationManagement',
      component: () => import('@/views/application-management/application-list/index.vue'),
      meta: {
        locale: 'menu.application_management.application_manage',
        requiresAuth: true,
        roles: ['*'],
      },
    },
    {
      path: 'ip-access-rule-management',
      name: 'IpAccessRuleManagement',
      component: () => import('@/views/application-management/ip-management/index.vue'),
      meta: {
        locale: 'menu.application_management.ip_access_rule_management',
        requiresAuth: true,
        roles: ['*'],
      },
    },
  ],
};
