/**
 * 角色管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

const api = {
  page: '/admin/transform-task-instance/page',
  executeData: '/admin/transform-task-instance/executeData',
  delete: '/admin/transform-task-instance/delete',
  getById: '/admin/transform-task-instance/getById',
  dailyStatsSummary: '/admin/transform-task-daily-stats/summary',
};

export function page(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function executeData(param: any) {
  return httpClient.post<any>({ url: api.executeData, data: param });
}

export function deleteById(param: any) {
  return httpClient.delete<any>({ url: api.delete, params: param });
}

export function getById(param: any) {
  return httpClient.get<any>({ url: api.getById, params: param });
}

export function dailyStatsSummary() {
  return httpClient.get<any>({ url: api.dailyStatsSummary });
}
