import { createRouter, createWebHistory, LocationQueryRaw, NavigationGuardNext, RouteLocationNormalized } from 'vue-router';
// eslint-disable-next-line import/no-named-as-default
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';

import usePermission from '@/hooks/permission';
import { useTabBarStore, useUserStore } from '@/store';
import { tokenManager } from '@sparkzxl/ui-components';
import defaultSettings from '@/config/setting.config';
import { clearLocalSession } from '@/components/http-client';
import { FORBIDDEN_ERROR_ROUTE, INTERNAL_SERVER_ERROR_ROUTE, NOT_FOUND_ROUTE, REDIRECT_MAIN } from '@/router/base';
import { DEFAULT_ROUTE_NAME, LOGIN_ROUTE_REDIRECT, LOGIN_ROUTE_NAME, NOT_FOUND, REDIRECT_ROUTE_NAME } from '@/router/constants';
import { LOGIN_ROUTE_DATA } from './modules/login';
import appRoutes from './modules';
import { tenantContext } from '@/utils/tenant-context';
import { message as Message } from 'antdv-next';

export const DEFAULT_LAYOUT = () => import('@/layout/default-layout.vue');

const { routesWhiteList } = defaultSettings;
// NProgress Configuration
NProgress.configure({ showSpinner: false });

/**
 * 仅 master 租户上下文可进入的页面守卫；tenantContext 由 userStore.info() 内的
 * loadTenantContext() 从服务端加载，两个已认证分支在该调用完成后才可读取。
 */
function guardMasterTenantOnly(to: RouteLocationNormalized, next: NavigationGuardNext): boolean {
  if (to.meta?.masterTenantOnly && tenantContext.tenantId !== 'master') {
    Message.warning('仅 master 租户上下文可管理租户');
    next({ path: '/' });
    NProgress.done();
    return true;
  }
  return false;
}

const router = createRouter({
  history: createWebHistory(''),
  routes: [
    LOGIN_ROUTE_DATA,
    {
      name: DEFAULT_ROUTE_NAME,
      path: '/',
      component: DEFAULT_LAYOUT,
      children: appRoutes,
    },
    REDIRECT_MAIN,
    NOT_FOUND_ROUTE,
    INTERNAL_SERVER_ERROR_ROUTE,
    FORBIDDEN_ERROR_ROUTE,
  ],
  scrollBehavior() {
    return { top: 0 };
  },
});

router.beforeEach(async (to, from, next) => {
  NProgress.start();
  const userStore = useUserStore();
  function crossroads() {
    const Permission = usePermission();
    if (Permission.accessRouter(to)) {
      next();
    } else {
      const destination = Permission.findFirstPermissionRoute(appRoutes, userStore.roles) || NOT_FOUND;
      next(destination);
    }
    NProgress.done();
  }
  if (tokenManager.getAccessToken()) {
    if (to.name === LOGIN_ROUTE_NAME) {
      next({ path: '/' });
      NProgress.done();
    }
    if (userStore.roles.length > 0) {
      if (guardMasterTenantOnly(to, next)) return;
      crossroads();
    } else {
      try {
        await userStore.info();
        if (guardMasterTenantOnly(to, next)) return;
        crossroads();
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (error) {
        // 用户信息加载失败时只做本地清理；远程 logout 可能因凭证失效再次 401。
        clearLocalSession();
        userStore.resetInfo();
        next(
          LOGIN_ROUTE_REDIRECT({
            query: {
              redirect: to.name,
              ...to.query,
            } as LocationQueryRaw,
          }),
        );
        NProgress.done();
      }
    }
  } else {
    if (routesWhiteList.indexOf(<string>to.name) !== -1) {
      next();
      NProgress.done();
      return;
    }
    next(
      LOGIN_ROUTE_REDIRECT({
        query: {
          redirect: to.name,
          ...to.query,
        } as LocationQueryRaw,
      }),
    );
    NProgress.done();
  }
});

router.afterEach((to) => {
  // 仅记录 root 布局下的真实页面；登录、异常和 redirect 中转不进入页签。
  if (to.name && to.name !== REDIRECT_ROUTE_NAME && to.matched.some((item) => item.name === DEFAULT_ROUTE_NAME)) {
    useTabBarStore().addTab(to);
  }
});

export default router;
