/**
 * 模型管理模块 - 字段联动规则映射
 *
 * 引用全局通用规则，定义模块特定的联动规则
 */

import type { FieldDependency, FormRecord } from '@sparkzxl/shared-types';
import {
  conditions as globalConditions,
  handlers as globalHandlers,
  resolveDependencies as baseResolveDependencies,
} from '@sparkzxl/ui-components';

// ============================================
// 条件函数包含全局预定义的条件函数，用于联动规则
// ============================================
export const conditions = {
  ...globalConditions,
  // 自定义conditions
};

export const handlers = {
  // 保留全局处理器
  ...globalHandlers,
  // 自定义处理器
};

const NUMERIC_FIELD_TYPES = ['NUMBER', 'BIG_DECIMAL'];

// ============================================
// 模块特定的联动规则
// ============================================
const customRules: Record<string, FieldDependency> = {
  showRequestOnlyField: {
    watchField: 'dataType',
    action: 'show',
    submissionMode: 'include',
    immediate: true,
    condition: conditions.equals('request'),
  },
  hideRequestOnlyField: {
    watchField: 'dataType',
    action: 'hide',
    submissionMode: 'exclude',
    immediate: true,
    condition: conditions.notEquals('request'),
  },
  showRequestNumericField: {
    watchField: 'dataType',
    action: 'show',
    submissionMode: 'include',
    immediate: true,
    condition: (_value, formModel) => formModel.dataType === 'request' && NUMERIC_FIELD_TYPES.includes(formModel.fieldType),
  },
  hideRequestNumericField: {
    watchField: 'dataType',
    action: 'hide',
    submissionMode: 'exclude',
    immediate: true,
    condition: (_value, formModel) => formModel.dataType !== 'request' || !NUMERIC_FIELD_TYPES.includes(formModel.fieldType),
  },
  showNumericFieldWhenFieldTypeChange: {
    watchField: 'fieldType',
    action: 'show',
    submissionMode: 'include',
    immediate: true,
    condition: (value, formModel) => formModel.dataType === 'request' && NUMERIC_FIELD_TYPES.includes(value),
  },
  hideNumericFieldWhenFieldTypeChange: {
    watchField: 'fieldType',
    action: 'hide',
    submissionMode: 'exclude',
    immediate: true,
    condition: (value, formModel) => formModel.dataType !== 'request' || !NUMERIC_FIELD_TYPES.includes(value),
  },
};

// ============================================
// 模块专用的配置解析函数
// ============================================
export function resolveDependencies(config: FormRecord): FormRecord {
  return baseResolveDependencies(config, customRules, 'ApiModelEditForm');
}
