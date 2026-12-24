export default {
  path: 'sms-record-management',
  name: 'SmsRecordManagement',
  component: () => import('@/views/sms-record-management/index.vue'),
  meta: {
    locale: 'menu.sms_record_management',
    requiresAuth: true,
    icon: 'icon-sms-config',
    iconType: 'iconfont' as const,
    roles: ['*'],
  },
};
