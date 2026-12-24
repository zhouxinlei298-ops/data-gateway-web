/**
 * 角色管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

const api = {
  page: '/admin/api/page',
  filterList: '/admin/api/filterList',
  save: '/admin/api/save',
  update: '/admin/api/update',
  delete: '/admin/api/delete',
  getById: '/admin/api/getById',
  exportJson: '/admin/api/export',
  refreshCache: '/admin/api/refreshCache',
};

export function page(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function filterList(queryParam: any) {
  return httpClient.post<any[]>({ url: api.filterList, data: queryParam });
}

export function update(param: any) {
  return httpClient.post<any>({ url: api.update, data: param });
}

export function deleteById(param: any) {
  return httpClient.delete<any>({ url: api.delete, params: param });
}

export function getById(param: any) {
  return httpClient.get<any>({ url: api.getById, params: param });
}

export function exportJson(queryParam: any) {
  return httpClient.downloadFile({ url: api.exportJson, method: 'post', data: queryParam });
}

export function refreshCache(queryParam: any) {
  return httpClient.post<any>({ url: api.refreshCache, data: queryParam });
}
