import { LocationQueryRaw, useRouter } from 'vue-router';
import { notification } from 'antdv-next';

import { useUserStore } from '@/store';
import { LOGIN_ROUTE_REDIRECT } from '@/router/constants';

export default function useUser() {
  const router = useRouter();
  const userStore = useUserStore();
  const logout = async () => {
    await userStore.logout();
    const currentRoute = router.currentRoute.value;
    notification.success({
      title: '提示',
      description: '退出登录成功',
      duration: 2,
    });
    await router.push(
      LOGIN_ROUTE_REDIRECT({
        query: {
          ...router.currentRoute.value.query,
          redirect: currentRoute.name as string,
        } as LocationQueryRaw,
      }),
    );
  };
  return {
    logout,
  };
}
