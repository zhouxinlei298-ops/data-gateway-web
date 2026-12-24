/**
 * 映射通用规则 api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

export type MappingRuleType = 'DEFAULT' | 'CONDITION' | 'COMPOSE' | 'TYPE_CONVERSION';

export interface MappingRuleQuery {
  id?: number | string;
  ruleCode?: string;
  ruleName?: string;
  ruleType?: MappingRuleType;
  sourceTemplateId?: number | string;
  status?: boolean;
}

export interface MappingRulePayload {
  id?: number | string;
  ruleCode: string;
  ruleName: string;
  ruleType: MappingRuleType;
  sourceTemplateId?: number | string;
  ruleConfig: string;
  templateParams?: string;
  status: boolean;
}

export interface MappingRuleVO extends MappingRulePayload {
  id: number | string;
  createdBy?: string;
  createdAt?: string;
  updatedBy?: string;
  updatedAt?: string;
}

const api = {
  page: '/admin/mapping-rule/page',
  list: '/admin/mapping-rule/list',
  getById: '/admin/mapping-rule/getById',
  save: '/admin/mapping-rule/save',
  update: '/admin/mapping-rule/update',
  delete: '/admin/mapping-rule/delete',
};

export function page(pageParam: PageParam, queryParam: MappingRuleQuery) {
  return httpClient.post<PageRecord<MappingRuleVO>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function list(param: MappingRuleQuery) {
  return httpClient.post<MappingRuleVO[]>({ url: api.list, data: param });
}

export function getById(param: { id: number | string }) {
  return httpClient.get<MappingRuleVO>({ url: api.getById, params: param });
}

export function save(param: MappingRulePayload) {
  return httpClient.post<boolean>({ url: api.save, data: param });
}

export function update(param: MappingRulePayload) {
  return httpClient.post<boolean>({ url: api.update, data: param });
}

export function deleteById(param: { id: number | string }) {
  return httpClient.delete<boolean>({ url: api.delete, params: param });
}
