/**
 * 角色管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

const api = {
  page: '/admin/transform-task/page',
  save: '/admin/transform-task/save',
  update: '/admin/transform-task/update',
  delete: '/admin/transform-task/delete',
  getById: '/admin/transform-task/getById',
  exportJson: '/admin/transform-task/export',
  refreshCache: '/admin/transform-task/refreshCache',
};

export function page(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function save(param: any) {
  return httpClient.post<any>({ url: api.save, data: param });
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
