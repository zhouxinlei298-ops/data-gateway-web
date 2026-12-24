/**
 * 角色管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

const api = {
  page: '/admin/transform-task-log/page',
  getById: '/admin/transform-task-log/getById',
};

export function page(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function getById(param: { id: string | number }) {
  return httpClient.get<any>({
    url: api.getById,
    params: param,
  });
}
