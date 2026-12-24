import { LOGIN_ROUTE_NAME } from '@/router/constants';
import type { RouteRecordRaw } from 'vue-router';

export const LOGIN_ROUTE_DATA: RouteRecordRaw = {
  path: '/login',
  name: LOGIN_ROUTE_NAME,
  component: () => import('@/views/login/index.vue'),
  meta: {
    title: '',
    requiresAuth: false,
  },
};
