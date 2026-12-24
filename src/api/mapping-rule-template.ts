/**
 * 映射规则模板 api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { MappingRuleType } from '@/api/mapping-rule';
import { PageParam, PageRecord } from '@/types/global';

export type MappingMode = 'SOURCE_VALUE' | 'STATIC_VALUE' | 'VALUE_MAPPING' | 'ADVANCED';

export type MappingRuleSkeletonComponent = 'input' | 'number' | 'select' | 'textarea' | 'tags';

export type MappingRuleTemplateParamType =
  'SOURCE_FIELD_PATHS' | 'SOURCE_FIELD_PATH' | 'TEXT' | 'NUMBER' | 'SELECT' | 'TEXT_ARRAY' | 'EXPRESSION';

export type MappingRuleTemplateDefaultStrategy = 'CURRENT_SOURCE_FIELD';

export interface MappingRuleTemplateQuery {
  ruleType?: MappingRuleType;
  status?: boolean;
}

export interface MappingRuleTemplateVO {
  id?: number | string;
  templateCode: string;
  templateName: string;
  ruleType: MappingRuleType;
  ruleConfig: string;
  templateParams?: string;
  sort?: number;
  status: boolean;
  remark?: string;
}

export interface MappingRuleSkeletonOption {
  label: string;
  value: string;
}

export interface MappingRuleSkeletonField {
  name: string;
  label: string;
  component: MappingRuleSkeletonComponent;
  placeholder?: string;
  help?: string;
  options?: MappingRuleSkeletonOption[];
}

export interface MappingRuleSkeletonSubtype {
  value: string;
  label: string;
  description?: string;
  fields: MappingRuleSkeletonField[];
}

export interface MappingRuleSkeletonVO {
  ruleType: MappingRuleType;
  typeField?: string;
  typeLabel?: string;
  subtypes: MappingRuleSkeletonSubtype[];
}

export interface MappingModeCapabilityVO {
  sourceValue: boolean;
  staticValue: boolean;
  valueMapping: boolean;
  defaultRule: boolean;
  conditionRule: boolean;
  composeRule: boolean;
  typeConversionRule: boolean;
}

export interface MappingModeVO {
  code: MappingMode;
  label: string;
  capability: MappingModeCapabilityVO;
  supportedRuleTypes: MappingRuleType[];
}

const api = {
  page: '/admin/mapping-rule-template/page',
  list: '/admin/mapping-rule-template/list',
  getById: '/admin/mapping-rule-template/getById',
  getByTemplateCode: '/admin/mapping-rule-template/getByTemplateCode',
  listSkeletons: '/admin/mapping-rule-template/skeleton/list',
  listMappingModes: '/admin/mapping-rule-template/mode/list',
  save: '/admin/mapping-rule-template/save',
  update: '/admin/mapping-rule-template/update',
  updateStatus: '/admin/mapping-rule-template/updateStatus',
};

export function page(pageParam: PageParam, queryParam: MappingRuleTemplateQuery) {
  return httpClient.post<PageRecord<MappingRuleTemplateVO>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function list(param: MappingRuleTemplateQuery) {
  return httpClient.post<MappingRuleTemplateVO[]>({ url: api.list, data: param });
}

export function getByTemplateCode(param: { templateCode: string }) {
  return httpClient.get<MappingRuleTemplateVO>({ url: api.getByTemplateCode, params: param });
}

export function getById(param: { id: number | string }) {
  return httpClient.get<MappingRuleTemplateVO>({ url: api.getById, params: param });
}

export function listSkeletons() {
  return httpClient.get<MappingRuleSkeletonVO[]>({ url: api.listSkeletons });
}

export function listMappingModes() {
  return httpClient.get<MappingModeVO[]>({ url: api.listMappingModes });
}

export function save(param: MappingRuleTemplateVO) {
  return httpClient.post<boolean>({ url: api.save, data: param });
}

export function update(param: MappingRuleTemplateVO) {
  return httpClient.post<boolean>({ url: api.update, data: param });
}

export function updateStatus(param: { id: number | string; status: boolean }) {
  return httpClient.post<boolean>({ url: api.updateStatus, params: param });
}
