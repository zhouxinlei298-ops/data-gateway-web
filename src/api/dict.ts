/**
 * 字典管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import type { SelectOption } from '@sparkzxl/shared-types';
import { PageParam, PageRecord } from '@/types/global';

export interface DictVO {
  id: string | number;
  dataType: string;
  dataCode?: string;
  dataName: string;
  dataValue: string;
}

export interface DictDataTypeMapping {
  key: string;
  dataType: string;
}

const api = {
  page: '/admin/dict/page',
  categoryList: '/admin/dict-group/list',
  deleteCategory: '/admin/dict-group/delete',
  listByDataTypes: '/admin/dict/listByDataTypes',
  deleteDict: '/admin/dict/delete',
  batchSaveDict: '/admin/dict/batch-save',
  refreshCache: '/admin/dict/refreshCache',
};

/** 字典项分页查询（服务端分页 + 服务端筛选） */
export function pageDict(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function dictCategoryList(param: any) {
  return httpClient.post<any>({ url: api.categoryList, data: param });
}

export function deleteCategory(param: any) {
  return httpClient.delete<any>({ url: api.deleteCategory, params: param });
}

export function listByDataTypes(dataTypes: string[]) {
  return httpClient.post<Record<string, DictVO[]>>({ url: api.listByDataTypes, data: { dataTypes: dataTypes } });
}

export async function listByDataType(param: any) {
  const dataType = param?.dataType;
  if (!dataType) {
    return [];
  }
  const dictGroupMap = await listByDataTypes([dataType]);
  return dictGroupMap?.[dataType] || [];
}

export function toDictSelectOptions(dictList: DictVO[] = []): SelectOption[] {
  return dictList.map((item) => ({
    key: item.id,
    label: item.dataName,
    value: item.dataValue,
  }));
}

export async function listDictOptionsByDataTypes(dataTypes: string[]) {
  const dictGroupMap = await listByDataTypes(dataTypes);
  return dataTypes.reduce<Record<string, SelectOption[]>>((optionMap, dataType) => {
    optionMap[dataType] = toDictSelectOptions(dictGroupMap?.[dataType] || []);
    return optionMap;
  }, {});
}

export async function listDictOptionsByKeys(mappings: DictDataTypeMapping[]) {
  const dataTypes = Array.from(new Set(mappings.map((item) => item.dataType)));
  const optionMap = await listDictOptionsByDataTypes(dataTypes);
  return mappings.reduce<Record<string, SelectOption[]>>((matchedOptionMap, item) => {
    matchedOptionMap[item.key] = optionMap[item.dataType] || [];
    return matchedOptionMap;
  }, {});
}

export function deleteDict(param: any) {
  return httpClient.delete<any>({ url: api.deleteDict, params: param });
}

export interface DictSaveItem {
  dataType: string;
  dataCode: string;
  dataName: string;
  dataValue: string;
  dataTags?: string;
  universalStandardCode?: string;
  remark?: string;
  sort?: number;
  status?: boolean;
}

export function batchSaveDict(param: { dataType: string; dictList: DictSaveItem[] }) {
  return httpClient.post<boolean>({ url: api.batchSaveDict, data: param });
}

export function refreshCache() {
  return httpClient.post<boolean>({ url: api.refreshCache });
}
