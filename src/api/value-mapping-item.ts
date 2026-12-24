/**
 * 值映射项 api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

const api = {
  page: '/admin/value-mapping-item/page',
  listByValueMappingId: '/admin/value-mapping-item/listByValueMappingId',
  getById: '/admin/value-mapping-item/getById',
  save: '/admin/value-mapping-item/save',
  update: '/admin/value-mapping-item/update',
  delete: '/admin/value-mapping-item/delete',
  batchSave: '/admin/value-mapping-item/batch-save',
};

/** 映射项分页查询（服务端分页 + 服务端筛选） */
export function pageItem(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function listByValueMappingId(param: any) {
  return httpClient.get<any>({ url: api.listByValueMappingId, params: param });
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

export interface ValueMappingItemSaveItem {
  valueMappingId?: number | string;
  sourceValue: string;
  targetValue: string;
  sort?: number;
}

export function batchSave(param: { valueMappingId: number | string; itemList: ValueMappingItemSaveItem[] }) {
  return httpClient.post<boolean>({ url: api.batchSave, data: param });
}
