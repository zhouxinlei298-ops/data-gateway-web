/**
 * 值映射规则组 api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

const api = {
  page: '/admin/value-mapping/page',
  list: '/admin/value-mapping/list',
  getById: '/admin/value-mapping/getById',
  save: '/admin/value-mapping/save',
  update: '/admin/value-mapping/update',
  delete: '/admin/value-mapping/delete',
};

export function page(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function list(param: any) {
  return httpClient.post<any>({ url: api.list, data: param });
}

export function getById(param: any) {
  return httpClient.get<any>({ url: api.getById, params: param });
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
