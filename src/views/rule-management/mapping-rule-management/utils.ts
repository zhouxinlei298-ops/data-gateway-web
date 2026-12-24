import { MappingRulePayload, MappingRuleType } from '@/api/mapping-rule';
import {
  MappingRuleSkeletonComponent,
  MappingRuleSkeletonVO,
  MappingRuleTemplateDefaultStrategy,
  MappingRuleTemplateParamType,
} from '@/api/mapping-rule-template';

export interface TemplateParamOption {
  label: string;
  value: string;
}

export interface TemplateParam {
  name: string;
  label: string;
  type: MappingRuleTemplateParamType;
  required?: boolean;
  defaultStrategy?: MappingRuleTemplateDefaultStrategy | '';
  placeholder?: string;
  defaultValue?: string | number | string[];
  options?: TemplateParamOption[];
}

export interface MappingRuleTemplate {
  id?: number | string;
  templateCode: string;
  templateName: string;
  ruleType: MappingRuleType;
  ruleConfig: string;
  templateParams: TemplateParam[];
}

export type RuleSkeletonValue = string | number | string[];

export interface RuleSkeletonField {
  name: string;
  label: string;
  component: MappingRuleSkeletonComponent;
  placeholder?: string;
  options?: TemplateParamOption[];
  help?: string;
}

export interface RuleSkeletonSubtype {
  value: string;
  label: string;
  description?: string;
  fields: RuleSkeletonField[];
}

export interface RuleSkeletonConfig {
  typeField?: string;
  typeLabel?: string;
  subtypes: RuleSkeletonSubtype[];
}

export type RuleSkeletonConfigMap = Partial<Record<MappingRuleType, RuleSkeletonConfig>>;

export type RuleSkeletonState = Record<string, RuleSkeletonValue>;

export interface RuleTypeOption {
  label: string;
  value: MappingRuleType;
}

export const RULE_TYPE_OPTIONS: RuleTypeOption[] = [
  { label: '默认值', value: 'DEFAULT' },
  { label: '条件映射', value: 'CONDITION' },
  { label: '字段合成', value: 'COMPOSE' },
  { label: '类型转换', value: 'TYPE_CONVERSION' },
];

export const TEMPLATE_PARAM_TYPE_OPTIONS = [
  { label: '源字段路径多选', value: 'SOURCE_FIELD_PATHS' },
  { label: '源字段路径单选', value: 'SOURCE_FIELD_PATH' },
  { label: '文本', value: 'TEXT' },
  { label: '数字', value: 'NUMBER' },
  { label: '下拉', value: 'SELECT' },
  { label: '文本数组', value: 'TEXT_ARRAY' },
  { label: '表达式', value: 'EXPRESSION' },
];

export const DEFAULT_STRATEGY_OPTIONS = [
  { label: '无', value: '' },
  { label: '当前源字段', value: 'CURRENT_SOURCE_FIELD' satisfies MappingRuleTemplateDefaultStrategy },
];

export const TEMPLATE_PARAM_TYPE_BY_NAME: Record<string, TemplateParam['type']> = {
  sourceFieldPath: 'SOURCE_FIELD_PATH',
  sourceFieldPaths: 'SOURCE_FIELD_PATHS',
  separator: 'TEXT',
  rightValue: 'TEXT',
  template: 'TEXT',
  value: 'TEXT',
  key: 'TEXT',
  expression: 'EXPRESSION',
  sourcePattern: 'TEXT',
  targetPattern: 'TEXT',
  scale: 'NUMBER',
  roundingMode: 'SELECT',
  trueValues: 'TEXT_ARRAY',
  falseValues: 'TEXT_ARRAY',
  numberType: 'SELECT',
};

const TEMPLATE_PARAM_META_BY_NAME: Record<string, Pick<TemplateParam, 'label' | 'placeholder'>> = {
  sourceFieldPath: { label: '条件源字段', placeholder: '请选择条件源字段' },
  sourceFieldPaths: { label: '合成源字段', placeholder: '请选择合成源字段' },
  separator: { label: '分隔符', placeholder: '例如 .、-、/、空格' },
  rightValue: { label: '比较值', placeholder: '请输入比较值' },
  template: { label: '合成模板', placeholder: '例如 ${firstName}-${lastName}' },
  value: { label: '默认值', placeholder: '请输入默认值' },
  key: { label: '配置键', placeholder: '请输入配置键' },
  expression: { label: '默认值表达式', placeholder: '请输入默认值表达式' },
  sourcePattern: { label: '源日期格式', placeholder: '例如 yyyyMMdd' },
  targetPattern: { label: '目标日期格式', placeholder: '例如 yyyy-MM-dd' },
  scale: { label: '小数位数', placeholder: '请输入小数位数' },
  roundingMode: { label: '舍入模式', placeholder: '请选择舍入模式' },
  trueValues: { label: '真值集合', placeholder: '输入后回车添加，例如 true、Y、1' },
  falseValues: { label: '假值集合', placeholder: '输入后回车添加，例如 false、N、0' },
  numberType: { label: '数字类型', placeholder: '请选择数字类型' },
};

export function getTemplateParamDisplayLabel(param: Pick<TemplateParam, 'name' | 'label'>) {
  return param.label || TEMPLATE_PARAM_META_BY_NAME[param.name]?.label || param.name;
}

export function getTemplateParamDisplayPlaceholder(param: Pick<TemplateParam, 'name' | 'label' | 'placeholder'>) {
  return param.placeholder || TEMPLATE_PARAM_META_BY_NAME[param.name]?.placeholder || `请输入${getTemplateParamDisplayLabel(param)}`;
}

const EMPTY_RULE_SKELETON_SUBTYPE: RuleSkeletonSubtype = {
  value: '',
  label: '',
  fields: [],
};

export const BUILTIN_RULE_CODES = [
  'DEFAULT_STATIC_VALUE',
  'DEFAULT_CONFIG_VALUE',
  'DEFAULT_EXPRESSION_VALUE',
  'CONDITION_SOURCE_EQ_VALUE',
  'CONDITION_SOURCE_NOT_EMPTY',
  'CONDITION_SOURCE_CONTAINS_VALUE',
  'CONDITION_SOURCE_IN_VALUES',
  'CONDITION_SOURCE_STARTS_WITH_VALUE',
  'COMPOSE_SEPARATOR_VALUE',
  'TYPE_DATE_FORMAT_VALUE',
  'TYPE_DECIMAL_SCALE_VALUE',
  'TYPE_BOOLEAN_NORMALIZE_VALUE',
  'TYPE_NUMBER_NORMALIZE_VALUE',
];

let activeRuleSkeletonConfigs: RuleSkeletonConfigMap = {};
let activeRuleTypeOptions: RuleTypeOption[] = [];

export function getRuleTypeName(ruleType?: string) {
  return (
    activeRuleTypeOptions.find((item) => item.value === ruleType)?.label ||
    RULE_TYPE_OPTIONS.find((item) => item.value === ruleType)?.label ||
    ''
  );
}

export function getActiveRuleTypeOptions() {
  return [...activeRuleTypeOptions];
}

export function getActiveRuleTypeDatasourceOptions() {
  return activeRuleTypeOptions.map((item) => ({
    key: item.value,
    label: item.label,
    value: item.value,
  }));
}

export function applyRuleTypeOptionsToFormConfig(config: { fieldList?: Array<Record<string, any>> }) {
  const ruleTypeField = config.fieldList?.find((field) => field.fieldCode === 'ruleType');
  if (!ruleTypeField) {
    return;
  }
  ruleTypeField.datasource = {
    ...(ruleTypeField.datasource || {}),
    type: 'local',
    data: getActiveRuleTypeDatasourceOptions(),
  };
}

export function getDefaultRuleType() {
  return activeRuleTypeOptions[0]?.value || RULE_TYPE_OPTIONS[0].value;
}

export function getStatusName(status?: boolean) {
  return status ? '启用' : '禁用';
}

export function parseJsonStrict(value: string, fieldName: string) {
  try {
    return JSON.parse(value);
  } catch {
    throw new Error(`${fieldName} 不是合法 JSON`);
  }
}

export function formatJson(value?: string) {
  if (!value) {
    return '';
  }
  return JSON.stringify(JSON.parse(value), null, 2);
}

export function setRuleSkeletonConfigs(skeletons?: MappingRuleSkeletonVO[]) {
  const nextConfigs: RuleSkeletonConfigMap = {};
  const nextRuleTypeOptions: RuleTypeOption[] = [];

  (skeletons || []).forEach((skeleton) => {
    if (!isMappingRuleType(skeleton.ruleType) || !Array.isArray(skeleton.subtypes) || skeleton.subtypes.length === 0) {
      return;
    }
    nextRuleTypeOptions.push({
      label: getRuleTypeName(skeleton.ruleType),
      value: skeleton.ruleType,
    });
    nextConfigs[skeleton.ruleType] = {
      typeField: skeleton.typeField || undefined,
      typeLabel: skeleton.typeLabel || undefined,
      subtypes: skeleton.subtypes.map((subtype) => ({
        value: subtype.value,
        label: subtype.label,
        description: subtype.description,
        fields: (subtype.fields || []).map((field) => ({
          name: field.name,
          label: field.label,
          component: field.component || 'input',
          placeholder: field.placeholder,
          help: field.help,
          options: field.options || [],
        })),
      })),
    };
  });

  activeRuleSkeletonConfigs = nextConfigs;
  activeRuleTypeOptions = nextRuleTypeOptions;
}

export function getRuleSkeletonConfig(ruleType: MappingRuleType) {
  return activeRuleSkeletonConfigs[ruleType] || { subtypes: [] };
}

export function getDefaultRuleSkeletonState(ruleType: MappingRuleType): RuleSkeletonState {
  const config = getRuleSkeletonConfig(ruleType);
  const subtype = config.subtypes[0];
  const state: RuleSkeletonState = {};
  if (!subtype) {
    return state;
  }
  if (config.typeField) {
    state[config.typeField] = subtype.value;
  } else if (ruleType === 'CONDITION') {
    state.operator = subtype.value;
  }
  subtype.fields.forEach((field) => {
    state[field.name] = defaultSkeletonFieldValue(field);
  });
  return state;
}

export function getRuleSkeletonSubtype(ruleType: MappingRuleType, state: RuleSkeletonState) {
  const config = getRuleSkeletonConfig(ruleType);
  const subtypeValue = String(config.typeField ? state[config.typeField] || '' : state.operator || '');
  return config.subtypes.find((item) => item.value === subtypeValue) || config.subtypes[0] || EMPTY_RULE_SKELETON_SUBTYPE;
}

export function normalizeRuleSkeletonState(ruleType: MappingRuleType, state: RuleSkeletonState): RuleSkeletonState {
  const config = getRuleSkeletonConfig(ruleType);
  const subtype = getRuleSkeletonSubtype(ruleType, state);
  const next: RuleSkeletonState = {};
  if (config.typeField) {
    next[config.typeField] = subtype.value;
  } else if (ruleType === 'CONDITION') {
    next.operator = subtype.value;
  }
  subtype.fields.forEach((field) => {
    const value = state[field.name];
    next[field.name] = value === undefined || value === null || value === '' ? defaultSkeletonFieldValue(field) : value;
  });
  return next;
}

export function buildRuleConfigFromSkeleton(ruleType: MappingRuleType, state: RuleSkeletonState) {
  const normalizedState = normalizeRuleSkeletonState(ruleType, state);
  const subtype = getRuleSkeletonSubtype(ruleType, normalizedState);
  const payload: Record<string, RuleSkeletonValue> = {};
  const config = getRuleSkeletonConfig(ruleType);
  if (config.typeField) {
    payload[config.typeField] = subtype.value;
  } else if (ruleType === 'CONDITION') {
    payload.operator = subtype.value;
  }
  subtype.fields.forEach((field) => {
    payload[field.name] = normalizeSkeletonFieldOutput(field, normalizedState[field.name]);
  });
  return JSON.stringify(payload, null, 2);
}

export function parseRuleSkeletonState(ruleType: MappingRuleType, ruleConfig?: string): RuleSkeletonState {
  if (!ruleConfig) {
    return getDefaultRuleSkeletonState(ruleType);
  }
  try {
    const parsed = JSON.parse(ruleConfig) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return getDefaultRuleSkeletonState(ruleType);
    }
    const config = getRuleSkeletonConfig(ruleType);
    const state: RuleSkeletonState = {};
    if (config.typeField) {
      state[config.typeField] = String(parsed[config.typeField] || config.subtypes[0].value);
    } else if (ruleType === 'CONDITION') {
      state.operator = String(parsed.operator || config.subtypes[0].value);
    }
    const subtype = getRuleSkeletonSubtype(ruleType, state);
    subtype.fields.forEach((field) => {
      state[field.name] = normalizeSkeletonFieldInput(field, parsed[field.name]);
    });
    return normalizeRuleSkeletonState(ruleType, state);
  } catch {
    return getDefaultRuleSkeletonState(ruleType);
  }
}

export function syncTemplateParamsWithRuleConfig(
  ruleConfig: string,
  currentParams: TemplateParam[],
  skeletonFields: RuleSkeletonField[] = [],
) {
  const inferredParams = inferTemplateParamsFromRuleConfig(ruleConfig, skeletonFields);
  const currentParamMap = new Map(currentParams.map((param) => [param.name, param]));
  return inferredParams.map((param) => ({
    ...param,
    ...currentParamMap.get(param.name),
    name: param.name,
    type: param.type,
    defaultStrategy: param.defaultStrategy,
    options: currentParamMap.get(param.name)?.options?.length ? currentParamMap.get(param.name)?.options : param.options,
  }));
}

export function parseTemplateParams(value?: string): TemplateParam[] {
  if (!value) {
    return [];
  }
  const parsed = parseJsonStrict(value, '模板参数');
  if (!Array.isArray(parsed)) {
    throw new Error('模板参数必须是数组 JSON');
  }
  return parsed as TemplateParam[];
}

export function validateTemplateParamsList(params: TemplateParam[]) {
  const names = new Set<string>();

  for (const param of params) {
    if (!param.name) {
      return '模板参数存在未填写的参数名';
    }
    if (!param.label) {
      return `模板参数 ${param.name} 未填写标签`;
    }
    if (!param.type) {
      return `模板参数 ${param.name} 未选择类型`;
    }
    if (names.has(param.name)) {
      return `模板参数 ${param.name} 重复`;
    }
    names.add(param.name);

    const expectedType = TEMPLATE_PARAM_TYPE_BY_NAME[param.name];
    if (expectedType && param.type !== expectedType) {
      return `模板参数 ${param.name} 类型必须是 ${expectedType}`;
    }
    if (param.defaultStrategy && param.defaultStrategy !== 'CURRENT_SOURCE_FIELD') {
      return `模板参数 ${param.name} 默认策略不支持`;
    }
    if (param.defaultStrategy === 'CURRENT_SOURCE_FIELD' && param.type !== 'SOURCE_FIELD_PATH') {
      return `模板参数 ${param.name} 默认策略仅支持源字段路径单选`;
    }
    if (param.type === 'SELECT' && (!param.options || param.options.length === 0)) {
      return `下拉参数 ${param.name} 必须配置选项`;
    }
  }

  return '';
}

export function inferTemplateParamsFromRuleConfig(ruleConfig?: string, skeletonFields: RuleSkeletonField[] = []): TemplateParam[] {
  if (!ruleConfig) {
    return [];
  }

  const paramNames = new Set<string>();
  const skeletonFieldMap = new Map(
    skeletonFields
      .map((field) => [normalizePlaceholderParamName(extractPlaceholderName(field.placeholder) || field.name), field] as const)
      .filter(([name]) => !!name),
  );
  const placeholderPattern = /\$\{([a-zA-Z_][\w]*)\}/g;
  let match = placeholderPattern.exec(ruleConfig);

  while (match) {
    paramNames.add(normalizePlaceholderParamName(match[1]));
    match = placeholderPattern.exec(ruleConfig);
  }

  return Array.from(paramNames).map((name) => {
    const skeletonField = skeletonFieldMap.get(name);
    return {
      name,
      label: getTemplateParamDisplayLabel({ name, label: skeletonField?.label || '' }),
      type: TEMPLATE_PARAM_TYPE_BY_NAME[name] || getTemplateParamTypeFromSkeletonField(skeletonField),
      required: true,
      defaultStrategy: name === 'sourceFieldPath' ? 'CURRENT_SOURCE_FIELD' : '',
      placeholder: getTemplateParamDisplayPlaceholder({ name, label: '' }),
      defaultValue: '',
      options: skeletonField?.options || [],
    };
  });
}

function normalizePlaceholderParamName(name: string) {
  return name === 'leftPath' ? 'sourceFieldPath' : name;
}

function extractPlaceholderName(placeholder?: string) {
  const match = placeholder?.match(/^\$\{([a-zA-Z_][\w]*)}$/);
  return match?.[1] || '';
}

function getTemplateParamTypeFromSkeletonField(field?: RuleSkeletonField): TemplateParam['type'] {
  if (!field) {
    return 'TEXT';
  }
  if (field.component === 'tags') {
    return 'TEXT_ARRAY';
  }
  if (field.component === 'select') {
    return 'SELECT';
  }
  if (field.component === 'number') {
    return 'NUMBER';
  }
  if (field.component === 'textarea' && field.name === 'expression') {
    return 'EXPRESSION';
  }
  return 'TEXT';
}

function isMappingRuleType(ruleType?: string): ruleType is MappingRuleType {
  return RULE_TYPE_OPTIONS.some((item) => item.value === ruleType);
}

function defaultSkeletonFieldValue(field: RuleSkeletonField): RuleSkeletonValue {
  if (field.component === 'tags') {
    return field.placeholder ? [field.placeholder] : [];
  }
  if (field.component === 'select') {
    return field.placeholder || field.options?.[0]?.value || '';
  }
  return field.placeholder || '';
}

function normalizeSkeletonFieldInput(field: RuleSkeletonField, value: unknown): RuleSkeletonValue {
  if (field.component === 'tags') {
    if (Array.isArray(value)) {
      return value.map((item) => String(item));
    }
    return value === undefined || value === null || value === '' ? defaultSkeletonFieldValue(field) : [String(value)];
  }
  if (field.component === 'number') {
    if (typeof value === 'number') {
      return value;
    }
    return value === undefined || value === null || value === '' ? defaultSkeletonFieldValue(field) : Number(value);
  }
  return value === undefined || value === null || value === '' ? defaultSkeletonFieldValue(field) : String(value);
}

function normalizeSkeletonFieldOutput(field: RuleSkeletonField, value: RuleSkeletonValue): RuleSkeletonValue {
  if (field.component === 'tags') {
    return Array.isArray(value) ? value.filter((item) => item !== '') : [String(value)];
  }
  if (field.component === 'number' && typeof value === 'string' && value !== '') {
    return Number(value);
  }
  return value;
}

export function validateRulePayload(payload: MappingRulePayload) {
  if (!payload.ruleCode) {
    return '请输入规则编码';
  }
  if (!payload.ruleName) {
    return '请输入规则名称';
  }
  if (!payload.ruleType) {
    return '请选择规则类型';
  }
  if (!payload.ruleConfig) {
    return '请输入规则配置';
  }

  parseJsonStrict(payload.ruleConfig, '规则配置');
  const templateParams = parseTemplateParams(payload.templateParams);
  const templateParamsError = validateTemplateParamsList(templateParams);
  if (templateParamsError) {
    return templateParamsError;
  }

  return '';
}
