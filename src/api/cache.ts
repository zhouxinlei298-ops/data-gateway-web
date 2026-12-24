/**
 * 角色管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

const api = {
  page: '/admin/application-cache/page',
  delete: '/admin/application-cache/delKey',
  clearByKey: '/admin/application-cache/clearByKey',
};

export function page(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function deleteById(param: any) {
  return httpClient.delete<any>({ url: api.delete, params: param });
}

export function clearByKey(param: { key: string }) {
  return httpClient.delete<number>({ url: api.clearByKey, params: param });
}
