import { message } from 'antdv-next';
import type { Router } from 'vue-router';
import { httpClient, tokenManager, userInfoManager } from '@sparkzxl/ui-components';
import defaultSettings from '@/config/setting.config';
import { LOGIN_ROUTE_NAME } from '@/router/constants';
import { clearTenantContext, installTenantContextSynchronization } from '@/utils/tenant-context';

let handlingUnauthorized = false;

function showHttpErrorMessage(content: string): void {
  const key = `http-client-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  message.error({
    content,
    duration: 5,
    key,
  });
  window.setTimeout(() => {
    message.destroy(key);
  }, 5 * 1000);
}

export function clearLocalSession(): void {
  clearTenantContext();
  tokenManager.clearTokens();
  userInfoManager.clearUserInfo();
}

export function initializeHttpClient(router: Router): void {
  installTenantContextSynchronization();
  httpClient.init({
    baseUrl: import.meta.env.VITE_APP_BASE_API,
    tokenHeader: defaultSettings.tokenHeader,
    tokenType: 'Bearer',
    defaultTenantId: '',
    hooks: {
      onRequest: ({ config }) => {
        // 共享客户端仍会尝试注入 tenantId；在最终请求钩子删除，不修改共享包。
        Object.keys(config.headers).forEach((key) => {
          if (['tenantid', 'tenant-id', 'x-tenant-id'].includes(key.toLowerCase())) {
            config.headers.delete(key);
          }
        });
      },
    },
    globalHeaders: {},
    timeout: 15000,
    logoutUrl: '/oauth/logout',
    auth: {
      clearAuth: clearLocalSession,
      getTenantId: () => undefined,
    },
    error: {
      onBusinessError: (error) => {
        showHttpErrorMessage(error.message);
      },
      onForbidden: (error) => {
        showHttpErrorMessage(error.message);
      },
      onUnauthorized: () => {
        if (handlingUnauthorized) return;
        handlingUnauthorized = true;

        message.warning('登录已过期，请重新登录');

        const current = router.currentRoute.value;
        router
          .push({
            name: LOGIN_ROUTE_NAME,
            query: current.name === LOGIN_ROUTE_NAME ? current.query : { redirect: current.fullPath },
          })
          .catch(() => undefined)
          .finally(() => {
            handlingUnauthorized = false;
          });
      },
    },
  });
}
