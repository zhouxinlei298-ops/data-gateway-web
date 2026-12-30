import type {
  EnvelopeField,
  SchemaRuleTemplateVO,
  SchemaRuleTemplateInput,
  SkeletonField,
  SlotConfig,
  SlotValue,
} from '@/api/schema-rule-template';

export function defaultConfig(fields: SkeletonField[]): SlotConfig {
  const values: SlotConfig = {};
  for (const field of fields) {
    if (field.defaultValue != null) {
      // 字段清单可能包含子字段，编辑时不改动服务端声明中的默认样例。
      values[field.name] = JSON.parse(JSON.stringify(field.defaultValue));
    } else if (field.component === 'switch') values[field.name] = false;
    else if (field.component === 'tags' || field.component === 'field-table') values[field.name] = [];
  }
  return values;
}

export function slotError(field: SkeletonField, value?: SlotValue): string {
  if (value == null || (typeof value === 'string' && !value.trim()) || (Array.isArray(value) && !value.length)) {
    return field.required ? `请填写${field.label}` : '';
  }
  if (field.component === 'field-table') return '';
  const values = Array.isArray(value) ? value : [value];
  if (field.options?.length && values.some((item) => !field.options?.some((option) => option.value === item))) {
    return `请从列表中选择${field.label}`;
  }
  if (field.pattern) {
    const pattern = new RegExp(field.pattern);
    if (values.some((item) => !pattern.test(String(item)))) return '请填写 1 到 64 位字母、数字、下划线、点或短横线';
  }
  return '';
}

export function envelopeError(field: SkeletonField, rows: EnvelopeField[]) {
  let mapped = 0;
  function check(items: EnvelopeField[], parent = ''): string {
    const names = new Set<string>();
    for (const [index, row] of items.entries()) {
      const prefix = `${parent}第 ${index + 1} 行`;
      const isGroup = row.type === 'OBJECT';
      for (const column of field.columns || []) {
        if (isGroup && column.name === 'source') continue;
        const value = row[column.name as keyof EnvelopeField];
        const error = slotError(column, value);
        if (error) return `${prefix}，${error}`;
      }
      if (names.has(row.name)) return `${prefix}，字段名重复`;
      names.add(row.name);
      if (isGroup) {
        if (parent || !row.children?.length || row.source) return `${prefix}，对象只能包含一层非空子字段`;
        const error = check(row.children, `${prefix}的`);
        if (error) return error;
      } else {
        if (!row.source || row.children?.length) return `${prefix}，请选择字段来源并移除子字段`;
        if (row.source === 'request_param' && !field.requestParamNames?.includes(row.name)) {
          return `${prefix}，请从调用方请求参数中选择字段名`;
        }
        if (row.source === 'transform_task') mapped += 1;
      }
    }
    return '';
  }
  const error = check(rows);
  return error || (mapped === 1 ? '' : `必须有且只有一个字段来自「映射后的业务数据」，当前有 ${mapped} 个`);
}

export const kinds = [
  { value: 'REQUEST_DATA', label: '请求结构解析' },
  { value: 'RESPONSE_RESULT', label: '响应模型解析' },
  { value: 'RESPONSE_DATA', label: '响应结构解析' },
  { value: 'TARGET_PARAM_RULE', label: '目标入参规则' },
];

export function kindLabel(kind: string) {
  return kinds.find((item) => item.value === kind)?.label || '未知骨架';
}

export function scopeLabel(input: SchemaRuleTemplateInput) {
  const roles = input.applicableRoles?.split(',').map((role) => (role === 'TARGET' ? '目标资源' : '源资源'));
  const forms = input.applicableRpcTypes?.split(',').map((form) => (form === 'http' ? '接口' : '库表'));
  return `${input.applicableRoles ? roles?.join('、') : '不限角色'} · ${input.applicableRpcTypes ? forms?.join('、') : '不限形式'}`;
}

export function referenceLabel(row: SchemaRuleTemplateVO) {
  return `${row.referenceCount} 个${row.schemaKind === 'TARGET_PARAM_RULE' ? '任务' : '资源'}`;
}

export function lockReason(row: SchemaRuleTemplateVO) {
  if (row.builtin) return '内置模板不可停用';
  return row.referenceCount > 0 ? `已有 ${referenceLabel(row)}在使用，不能停用。要调整请复制为新模板后切换引用` : '';
}

export function switchTargets(source: SchemaRuleTemplateVO, rows: SchemaRuleTemplateVO[]) {
  return rows.filter((row) => row.status && row.schemaKind === source.schemaKind && row.templateCode !== source.templateCode);
}

export function codeError(code: string) {
  if (code.length > 64) return '模板编码不能超过 64 位';
  return /^[A-Z][A-Z0-9_]*(\.[A-Z][A-Z0-9_]*){2}$/.test(code) ? '' : '编码后缀请以大写字母开头，只能使用大写字母、数字和下划线';
}

export function errorText(error: unknown) {
  if (typeof error === 'string') return error;
  const result = error as { message?: string; msg?: string };
  return result?.msg || result?.message || '操作失败，请重试';
}
