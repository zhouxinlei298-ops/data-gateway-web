import type { MappingMode, MappingModeCapabilityVO, MappingModeVO } from '@/api/mapping-rule-template';

export type { MappingMode };

export interface FieldOption {
  id: number | string;
  fieldName?: string;
  fieldCode?: string;
  fieldPath?: string;
  paramPath?: string;
  paramCode?: string;
  label?: string;
}

export interface FieldMappingRow {
  id?: number | string;
  localId?: string;
  sourceFieldId?: number | string;
  sourceFieldCode?: string;
  sourceFieldName?: string;
  targetFieldId?: number | string;
  targetFieldCode?: string;
  targetFieldName?: string;
  mappingMode?: MappingMode;
  staticValue?: string;
  defaultValue?: string;
  valueMappingId?: number | string;
  valueMapping?: Record<string, string>;
  conditionRuleId?: number | string;
  defaultRuleId?: number | string;
  composeRuleId?: number | string;
  typeConversionRuleId?: number | string;
  transformExpr?: string;
  defaultRuleParams?: Record<string, unknown>;
  conditionRuleParams?: Record<string, unknown>;
  composeRuleParams?: Record<string, unknown>;
  typeConversionParams?: Record<string, unknown>;
  mappingModeName?: string;
  composeDescription?: string;
  sourceFieldPaths?: string[];
  separator?: string;
  [key: string]: unknown;
}

export interface ValueMappingOption {
  id: number | string;
  ruleName?: string;
  mappingName?: string;
  name?: string;
  mappingCode?: string;
  ruleCode?: string;
}

export interface TaskFieldMappingSubmitModel {
  requestTransform?: boolean;
  requestFieldMappingList?: FieldMappingRow[];
  requestShouldReEncrypt?: boolean | string;
  responseTransform?: boolean;
  responseFieldMappingList?: FieldMappingRow[];
  responseShouldReEncrypt?: boolean | string;
  [key: string]: unknown;
}

export interface SubmitValidationResult {
  valid: boolean;
  message?: string;
  /** 校验失败时对应的向导步骤（1=请求映射，2=响应映射），valid 时缺省 */
  failedStep?: number;
}

export interface MappingModeOption {
  label: string;
  value: MappingMode;
  capability: MappingModeCapabilityVO;
}

export interface TransformExprConfig {
  defaultValueRule?: Record<string, unknown>;
  conditionRule?: Record<string, unknown>;
  composeRule?: { sourceFieldPaths?: string[]; separator?: string } & Record<string, unknown>;
  typeConversionRule?: Record<string, unknown>;
}

const EMPTY_MAPPING_MODE_CAPABILITY: MappingModeCapabilityVO = {
  sourceValue: false,
  staticValue: false,
  valueMapping: false,
  defaultRule: false,
  conditionRule: false,
  composeRule: false,
  typeConversionRule: false,
};

export const MAPPING_MODE_OPTIONS: MappingModeOption[] = [];

const FRONTEND_ONLY_KEYS = [
  'localId',
  'mappingModeName',
  'sourceFieldCode',
  'sourceFieldName',
  'targetFieldCode',
  'targetFieldName',
  'composeDescription',
  'sourceFieldPaths',
  'separator',
  'defaultRuleParams',
  'conditionRuleParams',
  'composeRuleParams',
  'typeConversionParams',
  'ruleConfig',
  'valueMapping',
];

function normalizeMappingModeOption(mode: MappingModeVO): MappingModeOption {
  return {
    label: mode.label,
    value: mode.code,
    capability: mode.capability || EMPTY_MAPPING_MODE_CAPABILITY,
  };
}

export function setMappingModeOptionsFromServer(modes?: MappingModeVO[]) {
  MAPPING_MODE_OPTIONS.splice(0, MAPPING_MODE_OPTIONS.length);
  if (modes?.length) {
    MAPPING_MODE_OPTIONS.push(...modes.map(normalizeMappingModeOption));
    return [...MAPPING_MODE_OPTIONS];
  }
  return [...MAPPING_MODE_OPTIONS];
}

export function getMappingModeCapability(mappingMode?: string) {
  return getMappingModeCapabilityFromOptions(mappingMode, MAPPING_MODE_OPTIONS);
}

export function getMappingModeCapabilityFromOptions(mappingMode: string | undefined, options: MappingModeOption[]) {
  const option = options.find((item) => item.value === mappingMode);
  return option?.capability || EMPTY_MAPPING_MODE_CAPABILITY;
}

export function supportsStaticValue(mappingMode?: string) {
  return getMappingModeCapability(mappingMode).staticValue;
}

export function supportsValueMapping(mappingMode?: string) {
  return getMappingModeCapability(mappingMode).valueMapping;
}

export function supportsDefaultRule(mappingMode?: string) {
  return getMappingModeCapability(mappingMode).defaultRule;
}

export function supportsConditionRule(mappingMode?: string) {
  return getMappingModeCapability(mappingMode).conditionRule;
}

export function supportsComposeRule(mappingMode?: string) {
  return getMappingModeCapability(mappingMode).composeRule;
}

export function supportsTypeConversionRule(mappingMode?: string) {
  return getMappingModeCapability(mappingMode).typeConversionRule;
}

export function createLocalId() {
  return `fm_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

export function getFieldPath(field?: FieldOption) {
  return field?.fieldPath || field?.paramPath || '';
}

export function getFieldName(field?: FieldOption) {
  return field?.fieldName || field?.fieldCode || field?.paramCode || field?.label || '';
}

export function getFieldCode(field?: FieldOption) {
  return field?.fieldCode || field?.paramCode || '';
}

export function getValueMappingName(option?: ValueMappingOption) {
  return option?.ruleName || option?.mappingName || option?.name || option?.mappingCode || option?.ruleCode || '';
}

export function getMappingModeName(mappingMode?: string) {
  return MAPPING_MODE_OPTIONS.find((item) => item.value === mappingMode)?.label || mappingMode || '';
}

export function parseTransformExpr(transformExpr?: string): TransformExprConfig {
  if (!transformExpr) {
    return {};
  }
  try {
    return JSON.parse(transformExpr);
  } catch {
    return {};
  }
}

export function buildComposeTransformExpr(sourceFieldPaths: string[], separator: string) {
  return JSON.stringify({
    composeRule: {
      sourceFieldPaths,
      separator,
    },
  });
}

export function buildAdvancedTransformExpr(params: {
  defaultValueRule?: Record<string, unknown>;
  conditionRule?: Record<string, unknown>;
  composeRule?: Record<string, unknown>;
  typeConversionRule?: Record<string, unknown>;
}) {
  const config: Record<string, unknown> = {};

  if (params.defaultValueRule && Object.keys(params.defaultValueRule).length > 0) {
    config.defaultValueRule = params.defaultValueRule;
  }

  if (params.conditionRule && Object.keys(params.conditionRule).length > 0) {
    config.conditionRule = params.conditionRule;
  }

  if (params.composeRule && Object.keys(params.composeRule).length > 0) {
    config.composeRule = params.composeRule;
  }

  if (params.typeConversionRule && Object.keys(params.typeConversionRule).length > 0) {
    config.typeConversionRule = params.typeConversionRule;
  }

  return Object.keys(config).length > 0 ? JSON.stringify(config) : undefined;
}

export function normalizeFieldMapping(row: FieldMappingRow, sourceFields: FieldOption[], targetFields: FieldOption[]) {
  const config = parseTransformExpr(row.transformExpr);
  const defaultValueRule = config.defaultValueRule || {};
  const conditionRule = config.conditionRule || {};
  const composeRule = config.composeRule || {};
  const typeConversionRule = config.typeConversionRule || {};
  const sourceField = sourceFields.find((item) => String(item.id) === String(row.sourceFieldId));
  const targetField = targetFields.find((item) => String(item.id) === String(row.targetFieldId));
  const mappingMode = row.mappingMode;
  const sourceFieldPaths = row.sourceFieldPaths || composeRule.sourceFieldPaths || [];
  const separator = row.separator ?? composeRule.separator ?? '';

  return {
    ...row,
    localId: row.localId || createLocalId(),
    mappingMode,
    mappingModeName: getMappingModeName(mappingMode),
    sourceFieldCode: row.sourceFieldCode || getFieldCode(sourceField),
    sourceFieldName: row.sourceFieldName || getFieldName(sourceField),
    targetFieldCode: row.targetFieldCode || getFieldCode(targetField),
    targetFieldName: row.targetFieldName || getFieldName(targetField),
    sourceFieldPaths,
    separator,
    defaultRuleParams: row.defaultRuleParams || defaultValueRule,
    conditionRuleParams: row.conditionRuleParams || conditionRule,
    composeRuleParams: row.composeRuleParams || composeRule,
    typeConversionParams: row.typeConversionParams || typeConversionRule,
    composeDescription: mappingMode
      ? getComposeDescription(mappingMode, sourceFieldPaths, separator, row.staticValue, row.valueMappingId)
      : '',
  };
}

export function cleanFieldMappingForSubmit(row: FieldMappingRow) {
  const payload: FieldMappingRow = { ...row };

  FRONTEND_ONLY_KEYS.forEach((key) => {
    delete payload[key];
  });

  if (!supportsStaticValue(payload.mappingMode)) {
    delete payload.staticValue;
  }

  if (!supportsValueMapping(payload.mappingMode)) {
    delete payload.valueMappingId;
  }

  if (!supportsDefaultRule(payload.mappingMode)) {
    delete payload.defaultValue;
    delete payload.defaultRuleId;
  }

  if (!supportsConditionRule(payload.mappingMode)) {
    delete payload.conditionRuleId;
  }

  if (!supportsComposeRule(payload.mappingMode)) {
    delete payload.composeRuleId;
  }

  if (!supportsTypeConversionRule(payload.mappingMode)) {
    delete payload.typeConversionRuleId;
  }

  const hasRuleConfig =
    (supportsDefaultRule(payload.mappingMode) && payload.defaultRuleId) ||
    (supportsConditionRule(payload.mappingMode) && payload.conditionRuleId) ||
    (supportsComposeRule(payload.mappingMode) && payload.composeRuleId) ||
    (supportsTypeConversionRule(payload.mappingMode) && payload.typeConversionRuleId);

  if (!hasRuleConfig) {
    delete payload.transformExpr;
  }

  return payload;
}

export function buildTaskSubmitData<T extends TaskFieldMappingSubmitModel>(formModel: T) {
  return {
    ...formModel,
    requestShouldReEncrypt: formModel.requestShouldReEncrypt === true || formModel.requestShouldReEncrypt === '1',
    responseShouldReEncrypt: formModel.responseShouldReEncrypt === true || formModel.responseShouldReEncrypt === '1',
    requestFieldMappingList: (formModel.requestFieldMappingList || []).map(cleanFieldMappingForSubmit),
    responseFieldMappingList: (formModel.responseFieldMappingList || []).map(cleanFieldMappingForSubmit),
  };
}

export function validateTaskFieldMappingsForSubmit(formModel: TaskFieldMappingSubmitModel): SubmitValidationResult {
  if (formModel.requestTransform) {
    const result = validateFieldMappingListForSubmit('请求', formModel.requestFieldMappingList || []);
    if (!result.valid) {
      // 请求映射校验失败：附带向导步骤号，供表单定位到「请求映射」步骤
      return { ...result, failedStep: 1 };
    }
  }

  if (formModel.responseTransform) {
    const result = validateFieldMappingListForSubmit('响应', formModel.responseFieldMappingList || []);
    if (!result.valid) {
      // 响应映射校验失败：附带向导步骤号，供表单定位到「响应映射」步骤
      return { ...result, failedStep: 2 };
    }
  }

  return { valid: true };
}

function validateFieldMappingListForSubmit(label: string, list: FieldMappingRow[]): SubmitValidationResult {
  if (!list.length) {
    return { valid: false, message: `请至少配置一条${label}字段映射` };
  }

  const uniqueKeys = new Set<string>();
  for (let index = 0; index < list.length; index += 1) {
    const row = list[index];
    const prefix = `第${index + 1}条${label}字段映射`;
    if (isEmptyValue(row.sourceFieldId)) {
      return { valid: false, message: `${prefix}请选择源字段` };
    }
    if (isEmptyValue(row.targetFieldId)) {
      return { valid: false, message: `${prefix}请选择目标字段` };
    }
    if (isEmptyValue(row.mappingMode)) {
      return { valid: false, message: `${prefix}请选择取值模式` };
    }
    if (!MAPPING_MODE_OPTIONS.some((item) => item.value === row.mappingMode)) {
      return { valid: false, message: `${prefix}取值模式配置未加载或不支持` };
    }
    if (supportsStaticValue(row.mappingMode) && isEmptyValue(row.staticValue)) {
      return { valid: false, message: `${prefix}请输入静态值` };
    }
    if (supportsValueMapping(row.mappingMode) && isEmptyValue(row.valueMappingId)) {
      return { valid: false, message: `${prefix}请选择值映射规则` };
    }
    const uniqueKey = getFieldMappingUniqueKey(row);
    if (uniqueKeys.has(uniqueKey)) {
      return { valid: false, message: `${prefix}重复，请调整目标字段、取值模式或模式配置` };
    }
    uniqueKeys.add(uniqueKey);
  }

  return { valid: true };
}

function getFieldMappingUniqueKey(row: FieldMappingRow) {
  return joinUniqueParts(row.targetFieldId, row.mappingMode, getFieldMappingModeUniqueValue(row));
}

function getFieldMappingModeUniqueValue(row: FieldMappingRow) {
  const capability = getMappingModeCapability(row.mappingMode);
  return joinUniqueParts(
    capability.sourceValue ? row.sourceFieldId : '',
    capability.staticValue ? normalizeText(row.staticValue) : '',
    capability.valueMapping ? row.valueMappingId : '',
    capability.defaultRule ? row.defaultRuleId : '',
    capability.conditionRule ? row.conditionRuleId : '',
    capability.composeRule ? row.composeRuleId : '',
    capability.typeConversionRule ? row.typeConversionRuleId : '',
    hasRuleCapability(capability) ? normalizeText(row.transformExpr) : '',
  );
}

function hasRuleCapability(capability: MappingModeCapabilityVO) {
  return capability.defaultRule || capability.conditionRule || capability.composeRule || capability.typeConversionRule;
}

function normalizeKeyValue(value: unknown) {
  return value === undefined || value === null ? '' : String(value);
}

function joinUniqueParts(...values: unknown[]) {
  return values
    .map((value) => {
      const text = normalizeKeyValue(value);
      return `${text.length}:${text}`;
    })
    .join('');
}

function normalizeText(value: unknown) {
  return typeof value === 'string' ? value.trim() : normalizeKeyValue(value);
}

function isEmptyValue(value: unknown) {
  if (Array.isArray(value)) {
    return value.length === 0;
  }
  if (typeof value === 'string') {
    return value.trim() === '';
  }
  return value === undefined || value === null;
}

function getComposeDescription(
  mappingMode: MappingMode,
  sourceFieldPaths: string[],
  separator: string,
  staticValue?: string,
  valueMappingId?: number | string,
) {
  if (supportsStaticValue(mappingMode)) {
    return staticValue || '';
  }

  if (supportsValueMapping(mappingMode)) {
    return valueMappingId ? `值映射规则：${valueMappingId}` : '';
  }

  if (supportsComposeRule(mappingMode) && sourceFieldPaths.length) {
    return sourceFieldPaths.join(` ${separator || ''} `);
  }

  return '';
}
