/**
 * 接口配置模块 - 字段联动规则映射
 *
 * 引用全局通用规则，定义模块特定的联动规则
 */

import type { FieldDependency, FormRecord } from '@sparkzxl/shared-types';
import {
  conditions as globalConditions,
  handlers as globalHandlers,
  httpClient,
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
let apiModelOptionsCache: Array<{ code?: string; name?: string }> | null = null;

async function loadApiModelOptions() {
  if (apiModelOptionsCache) {
    return apiModelOptionsCache;
  }
  const result = await httpClient.post<unknown>({
    url: '/admin/model/filterList',
    data: { status: true },
  });
  apiModelOptionsCache = Array.isArray(result) ? result : [];
  return apiModelOptionsCache;
}

const customRules: Record<string, FieldDependency> = {
  // ===== 顺序解锁（防顺序颠倒）：所属应用 → 模型 → 其余字段 =====
  // 模型在未选所属应用前禁用；其余字段在「应用/模型/接口角色」齐备前禁用（接口角色默认 SOURCE 视为已选）
  enableModelField: {
    watchField: 'appId',
    action: 'enable',
    targetField: 'modelCode',
    immediate: true,
    condition: (value) => Boolean(value),
  },
  disableModelField: {
    watchField: 'appId',
    action: 'disable',
    targetField: 'modelCode',
    immediate: true,
    condition: (value) => !value,
  },
  showSourceApiField: {
    watchField: 'apiRole',
    action: 'show',
    submissionMode: 'include',
    immediate: true,
    condition: conditions.equals('SOURCE'),
  },
  hideSourceApiField: {
    watchField: 'apiRole',
    action: 'hide',
    submissionMode: 'exclude',
    immediate: true,
    condition: conditions.notEquals('SOURCE'),
  },
  showTargetApiField: {
    watchField: 'apiRole',
    action: 'show',
    submissionMode: 'include',
    immediate: true,
    condition: conditions.equals('TARGET'),
  },
  hideTargetApiField: {
    watchField: 'apiRole',
    action: 'hide',
    submissionMode: 'exclude',
    immediate: true,
    condition: conditions.notEquals('TARGET'),
  },
  setApiNameByModelName: {
    watchField: 'modelCode',
    action: 'setValue',
    targetField: 'apiName',
    condition: (value, formModel) => !formModel.id && !!value,
    handler: async (value, formModel) => {
      const models = await loadApiModelOptions();
      const selected = models.find((item) => String(item.code) === String(value));
      return selected?.name || formModel.apiName || '';
    },
  },
};

// ===== 顺序解锁（续）：其余字段在「所属应用/模型/接口角色」齐备前禁用 =====
// 接口角色有默认值 SOURCE，视为已选；字段初始禁用由 data-config.json 的 disabled: true 承担，
// 这里只负责选齐后的批量启用（监听 modelCode：它是链路最后一环）
const FOLLOW_UP_FIELDS = [
  'apiPath',
  'apiType',
  'rpcType',
  'requestMethod',
  'requestFormat',
  'requestDataSchema',
  'authType',
  'rateLimit',
  'apiName',
  'description',
  'requestExample',
  'requestIsEncrypted',
  'status',
] as const;

const prerequisitesReady = (_value: any, formModel: Record<string, any>) =>
  Boolean(formModel.appId) && Boolean(formModel.modelCode) && Boolean(formModel.apiRole);

const sequentialEnableRules: Record<string, FieldDependency> = Object.fromEntries(
  FOLLOW_UP_FIELDS.flatMap((field) => [
    [
      `enableFollowUp-${field}`,
      {
        watchField: 'modelCode',
        action: 'enable',
        targetField: field,
        condition: prerequisitesReady,
      },
    ],
    [
      `disableFollowUp-${field}`,
      {
        watchField: 'appId',
        action: 'disable',
        targetField: field,
        immediate: true,
        condition: (_v: any, formModel: Record<string, any>) => !prerequisitesReady(undefined, formModel),
      },
    ],
  ]),
);
Object.assign(customRules, sequentialEnableRules);

// ============================================
// 模块专用的配置解析函数
// ============================================
export function resolveDependencies(config: FormRecord): FormRecord {
  return baseResolveDependencies(config, customRules, 'ApiEditForm');
}
