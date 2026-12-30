import { httpClient } from '@sparkzxl/ui-components';
import type { PageParam, PageRecord } from '@/types/global';

export interface SchemaRuleTemplateQuery {
  keyword?: string;
  schemaKind?: string;
  status?: boolean;
  vendorName?: string;
  applicableRoles?: string;
  applicableRpcTypes?: string;
}

export interface SchemaRuleTemplateInput {
  id?: string;
  templateCode: string;
  templateName: string;
  schemaKind: string;
  skeletonType: string;
  vendorName?: string;
  applicableRoles?: string;
  applicableRpcTypes?: string;
  skeletonConfig: string;
  derivedFromCode?: string;
  sort?: number;
  status: boolean;
  remark?: string;
}

export interface SchemaRuleTemplateVO extends SchemaRuleTemplateInput {
  id: string;
  builtin: boolean;
  version: number;
  definition: string;
  summary: string;
  referenceCount: number;
}

const base = '/admin/schema-rule-template';

export function list(data: SchemaRuleTemplateQuery) {
  return httpClient.post<SchemaRuleTemplateVO[]>({ url: `${base}/list`, data });
}

export function getByTemplateCode(templateCode: string) {
  return httpClient.get<SchemaRuleTemplateVO>({ url: `${base}/getByTemplateCode`, params: { templateCode } });
}

export interface EnvelopeField {
  name: string;
  type: string;
  source?: string;
  required: boolean;
  children?: EnvelopeField[];
}

export type SlotValue = string | boolean | string[] | EnvelopeField[];
export type SlotConfig = Record<string, SlotValue>;

export interface SkeletonField {
  name: string;
  label: string;
  component: 'input' | 'autocomplete' | 'select' | 'switch' | 'tags' | 'field-table';
  required: boolean;
  defaultValue?: SlotValue;
  options?: { label: string; value: string }[];
  pattern?: string;
  suggestions?: string[];
  placeholder?: string;
  help?: string;
  columns?: SkeletonField[];
  requestParamNames?: string[];
}

export interface SchemaRuleSkeleton {
  schemaKind: string;
  skeletonType: string;
  label: string;
  description: string;
  fields: SkeletonField[];
}

export interface TemplatePreview {
  valid: boolean;
  message?: string;
  definition: string;
  summary: string;
}

export interface TemplateReference {
  id: string;
  name: string;
  code: string;
  appName?: string;
  status?: boolean;
}

export interface TemplateReferences {
  sources: TemplateReference[];
  targets: TemplateReference[];
  tasks: TemplateReference[];
}

export interface SwitchRequest {
  sourceTemplateCode: string;
  targetTemplateCode: string;
}

export interface SwitchPreview {
  references: TemplateReferences;
  sameDefinition: boolean;
  sourceSummary: string;
  targetSummary: string;
}

export function page(params: PageParam, data: SchemaRuleTemplateQuery) {
  return httpClient.post<PageRecord<SchemaRuleTemplateVO>>({ url: `${base}/page`, params, data });
}

export function listSkeletons() {
  return httpClient.get<SchemaRuleSkeleton[]>({ url: `${base}/skeleton/list` });
}

export function preview(data: SchemaRuleTemplateInput & { checkOnly?: boolean }) {
  return httpClient.post<TemplatePreview>({ url: `${base}/preview`, data });
}

export function save(data: SchemaRuleTemplateInput) {
  return httpClient.post<boolean>({ url: `${base}/save`, data });
}

export function update(data: SchemaRuleTemplateInput) {
  return httpClient.post<boolean>({ url: `${base}/update`, data });
}

export function updateStatus(data: { id: string; status: boolean }) {
  return httpClient.post<boolean>({ url: `${base}/updateStatus`, data });
}

export function references(templateCode: string) {
  return httpClient.get<TemplateReferences>({ url: `${base}/references`, params: { templateCode } });
}

export function previewSwitch(data: SwitchRequest) {
  return httpClient.post<SwitchPreview>({ url: `${base}/switchReferences/preview`, data });
}

export function switchReferences(data: SwitchRequest) {
  return httpClient.post<boolean>({ url: `${base}/switchReferences`, data });
}
