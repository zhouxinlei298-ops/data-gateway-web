/**
 * 租户设置模块 - 字段联动规则映射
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

// ============================================
// 模块特定的联动规则
// ============================================
const customRules: Record<string, FieldDependency> = {
  tenantIdDisabled: {
    watchField: 'id',
    immediate: true,
    action: 'disable',
    condition: conditions.isEditMode,
  },
  tenantIdEnabled: {
    watchField: 'id',
    immediate: true,
    action: 'enable',
    condition: conditions.isCreateMode,
  },
};

// ============================================
// 模块专用的配置解析函数
// ============================================
export function resolveDependencies(config: FormRecord): FormRecord {
  return baseResolveDependencies(config, customRules, 'TenantSettingForm');
}
