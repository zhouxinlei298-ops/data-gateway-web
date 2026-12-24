/**
 * 用户管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

const api = {
  page: '/admin/tenant/page',
  getByTenantId: '/admin/tenant/getByTenantId',
  list: '/admin/tenant/list',
  save: '/admin/tenant/save',
  update: '/admin/tenant/update',
  delete: '/admin/tenant/delete',
};

export function list() {
  return httpClient.post<any>({ url: api.list, data: {} });
}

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

export function getByTenantId(param: any) {
  return httpClient.get<any>({ url: api.getByTenantId, params: param });
}
