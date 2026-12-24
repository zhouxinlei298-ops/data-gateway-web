export default {
  path: 'sms-management',
  name: 'SmsManagement',
  component: () => import('@/views/system-management/sms-management/index.vue'),
  children: [
    {
      path: 'sms-config',
      name: 'SmsConfigRedirect',
      redirect: { name: 'SmsManagement', query: { tab: 'configs' } },
      meta: { hideInMenu: true },
    },
    {
      path: 'sms-templates',
      name: 'SmsTemplatesRedirect',
      redirect: { name: 'SmsManagement', query: { tab: 'templates' } },
      meta: { hideInMenu: true },
    },
  ],
  meta: {
    locale: 'menu.sms_management',
    requiresAuth: true,
    icon: 'icon-sms-config',
    iconType: 'iconfont' as const,
    roles: ['admin'],
    layout: 'baseLayout',
  },
};
