import { useLoading } from '@sparkzxl/ui-components';
import { ref, UnwrapRef } from 'vue';
import { AxiosResponse } from 'axios';
import { HttpResponse } from '@/api/interceptor';

// use to fetch list
// Don't use async function. It doesn't work in async function.
// Use the bind function to add parameters
// example: useRequest(api.bind(null, {}))

export default function useRequest<T>(
  api: () => Promise<AxiosResponse<HttpResponse>>,
  defaultValue = [] as unknown as T,
  isLoading = true,
) {
  const { loading, setLoading } = useLoading(isLoading);
  const response = ref<T>(defaultValue);
  api()
    .then((res) => {
      const payload = res.data as unknown as HttpResponse<T>;
      if (payload?.code !== 20000) {
        return;
      }
      response.value = payload.data as unknown as UnwrapRef<T>;
    })
    .catch(() => {
      // 保持业务组件传入的空态默认值，避免旧演示页因接口失败产生未处理异常。
    })
    .finally(() => {
      setLoading(false);
    });
  return { loading, response };
}
