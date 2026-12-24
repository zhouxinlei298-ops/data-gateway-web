import type { RouteRecordRaw } from 'vue-router';
import { REDIRECT_ROUTE_NAME } from '@/router/constants';

export const DEFAULT_LAYOUT = () => import('@/layout/default-layout.vue');

export const REDIRECT_MAIN: RouteRecordRaw = {
  path: '/redirect',
  name: 'redirectWrapper',
  component: DEFAULT_LAYOUT,
  meta: {
    requiresAuth: true,
    hideInMenu: true,
  },
  children: [
    {
      path: '/redirect/:path',
      name: REDIRECT_ROUTE_NAME,
      component: () => import('@/views/redirect/index.vue'),
      meta: {
        requiresAuth: true,
        hideInMenu: true,
      },
    },
  ],
};

export const NOT_FOUND_ROUTE: RouteRecordRaw = {
  path: '/:pathMatch(.*)*',
  name: 'notFound',
  component: () => import('@/views/exception/404/index.vue'),
};

export const INTERNAL_SERVER_ERROR_ROUTE: RouteRecordRaw = {
  path: '/500',
  name: '500',
  component: () => import('@/views/exception/500/index.vue'),
};

export const FORBIDDEN_ERROR_ROUTE: RouteRecordRaw = {
  path: '/403',
  name: '403',
  component: () => import('@/views/exception/403/index.vue'),
};
