<template>
  <SpAModal
    :open="open"
    width="min(860px, 92vw)"
    title="规则模板详情"
    title-align="start"
    destroy-on-hidden
    cancel-text="关闭"
    :footer="readonlyModalFooter"
    @cancel="handleClose"
  >
    <div class="rule-template-detail">
      <SpATabs v-model:active-key="activeTab" class="rule-template-detail__tabs" :items="detailTabs">
        <template #contentRender="{ item }">
          <!-- Tab1 基本信息 -->
          <section v-if="item.key === 'basic'" class="rule-template-detail__block">
            <dl class="rule-template-detail__grid">
              <div>
                <dt>模板编码</dt>
                <dd class="is-mono">{{ detail?.templateCode || '-' }}</dd>
              </div>
              <div>
                <dt>模板名称</dt>
                <dd :title="detail?.templateName || ''">{{ detail?.templateName || '-' }}</dd>
              </div>
              <div>
                <dt>规则类型</dt>
                <dd>
                  <SpATag v-if="getRuleTypeName(detail?.ruleType)" color="processing">
                    {{ getRuleTypeName(detail?.ruleType) }}
                  </SpATag>
                  <span v-else>-</span>
                </dd>
              </div>
              <div>
                <dt>排序</dt>
                <dd>{{ detail?.sort ?? '-' }}</dd>
              </div>
              <div>
                <dt>状态</dt>
                <dd>
                  <SpATag v-if="detail?.status !== undefined" :color="detail?.status ? 'success' : 'default'">
                    {{ getStatusName(detail?.status) }}
                  </SpATag>
                  <span v-else>-</span>
                </dd>
              </div>
              <div class="rule-template-detail__grid--full">
                <dt>备注</dt>
                <dd :title="detail?.remark || ''">{{ detail?.remark || '-' }}</dd>
              </div>
            </dl>
          </section>

          <!-- Tab2 规则配置 -->
          <section v-else-if="item.key === 'ruleConfig'" class="rule-template-detail__block">
            <header class="rule-template-detail__header">
              <div class="rule-template-detail__meta">
                <span class="rule-template-detail__hint">只读 JSON，${参数名} 占位符与模板参数对应</span>
              </div>
              <SpAButton v-if="ruleConfigRaw && ruleConfigParseable" size="small" variant="text" @click="toggleRuleConfigFormat">
                {{ ruleConfigPretty ? '原始' : '格式化' }}
              </SpAButton>
            </header>
            <pre v-if="ruleConfigText" class="rule-template-detail__code">{{ ruleConfigText }}</pre>
            <p v-else class="rule-template-detail__code rule-template-detail__code--empty">暂无规则配置</p>
          </section>

          <!-- Tab3 模板参数 -->
          <section v-else-if="item.key === 'templateParams'" class="rule-template-detail__block">
            <header class="rule-template-detail__header">
              <div class="rule-template-detail__meta">
                <span class="rule-template-detail__hint">规则执行时由调用方填写的输入项</span>
              </div>
              <span class="rule-template-detail__count">{{ paramRows.length }} 个参数</span>
            </header>
            <table v-if="paramRows.length" class="rule-template-detail__table">
              <thead>
                <tr>
                  <th>参数名</th>
                  <th>类型</th>
                  <th>标签</th>
                  <th>必填</th>
                  <th>占位提示</th>
                  <th>默认值</th>
                  <th>选项 JSON</th>
                  <th>默认策略</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="param in paramRows" :key="param.name">
                  <td class="is-mono">{{ param.name }}</td>
                  <td>
                    <SpATag :color="getParamTypeColor(param.type)" class="rule-template-detail__type-tag">
                      {{ getParamTypeLabel(param.type) }}
                    </SpATag>
                  </td>
                  <td>{{ getTemplateParamDisplayLabel(param) }}</td>
                  <td>
                    <SpATag :color="param.required ? 'success' : 'default'">{{ param.required ? '必填' : '可选' }}</SpATag>
                  </td>
                  <td>{{ param.placeholder || '-' }}</td>
                  <td>{{ formatParamValue(param.defaultValue) }}</td>
                  <td>
                    <span v-if="param.options?.length" class="rule-template-detail__options" :title="JSON.stringify(param.options)">
                      {{ JSON.stringify(param.options) }}
                    </span>
                    <span v-else>-</span>
                  </td>
                  <td>{{ getDefaultStrategyLabel(param.defaultStrategy) }}</td>
                </tr>
              </tbody>
            </table>
            <p v-else class="rule-template-detail__empty">
              {{ templateParams.error ? '模板参数格式异常，无法解析' : '暂无模板参数' }}
            </p>
          </section>
        </template>
      </SpATabs>
    </div>
  </SpAModal>
</template>

<script setup lang="ts">
  import { computed, ref, watch } from 'vue';
  import type {
    MappingRuleTemplateDefaultStrategy,
    MappingRuleTemplateParamType,
    MappingRuleTemplateVO,
  } from '@/api/mapping-rule-template';
  import {
    DEFAULT_STRATEGY_OPTIONS,
    getRuleTypeName,
    getStatusName,
    getTemplateParamDisplayLabel,
    TEMPLATE_PARAM_TYPE_OPTIONS,
    TemplateParam,
  } from '@/views/rule-management/mapping-rule-management/utils';
  import { readonlyModalFooter } from '@/utils/modal-footer';

  const props = defineProps<{
    open: boolean;
    data?: MappingRuleTemplateVO;
  }>();

  const emit = defineEmits<{
    (event: 'update:open', value: boolean): void;
  }>();

  // —— 详情 Tab：默认「基本信息」；弹窗复用不销毁本组件实例（destroy-on-hidden 仅销毁弹窗内容），
  // 二次打开需由 open watch 重置，避免残留上次选中的 Tab（参照 TaskViewModal 同款重置）
  const activeTab = ref('basic');
  const detailTabs = [
    { key: 'basic', label: '基本信息' },
    { key: 'ruleConfig', label: '规则配置' },
    { key: 'templateParams', label: '模板参数' },
  ];

  // 详情快照：打开时浅拷贝，避免引用复用导致二次打开不刷新（见 AGENTS.md EditModal 防坑约定）
  const detail = ref<MappingRuleTemplateVO>();

  // —— 规则配置：只读 JSON 块，支持格式化/原始切换，解析失败回退原文
  const ruleConfigPretty = ref(true);

  // watch 置于被引用的 ref 声明之后，immediate 执行时不踩 TDZ
  watch(
    () => props.open,
    (open) => {
      if (open) {
        detail.value = props.data ? { ...props.data } : undefined;
        ruleConfigPretty.value = true;
        activeTab.value = 'basic';
      }
    },
    { immediate: true },
  );
  const ruleConfigRaw = computed(() => detail.value?.ruleConfig || '');
  const ruleConfigParseable = computed(() => stringifyJsonSafe(ruleConfigRaw.value) !== ruleConfigRaw.value);
  const ruleConfigText = computed(() => (ruleConfigPretty.value ? stringifyJsonSafe(ruleConfigRaw.value) : ruleConfigRaw.value));

  function toggleRuleConfigFormat() {
    ruleConfigPretty.value = !ruleConfigPretty.value;
  }

  function stringifyJsonSafe(value?: string) {
    if (!value) {
      return '';
    }
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      // 非法 JSON 不让渲染失败，直接回退原文展示
      return value;
    }
  }

  // —— 模板参数：安全解析为只读表格行
  const templateParams = computed<{ rows: TemplateParam[]; error: boolean }>(() => parseParamsSafe(detail.value?.templateParams));
  const paramRows = computed(() => templateParams.value.rows);

  function parseParamsSafe(value?: string): { rows: TemplateParam[]; error: boolean } {
    if (!value) {
      return { rows: [], error: false };
    }
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? { rows: parsed as TemplateParam[], error: false } : { rows: [], error: true };
    } catch {
      return { rows: [], error: true };
    }
  }

  const PARAM_TYPE_LABELS: Record<string, string> = Object.fromEntries(TEMPLATE_PARAM_TYPE_OPTIONS.map((item) => [item.value, item.label]));

  // 参数类型语义 tag 配色：源字段类蓝、文本灰、数字金、下拉紫、数组青、表达式极客蓝
  const PARAM_TYPE_TAG_COLORS: Record<MappingRuleTemplateParamType, string> = {
    SOURCE_FIELD_PATHS: 'processing',
    SOURCE_FIELD_PATH: 'processing',
    TEXT: 'default',
    NUMBER: 'gold',
    SELECT: 'purple',
    TEXT_ARRAY: 'cyan',
    EXPRESSION: 'geekblue',
  };

  function getParamTypeLabel(type?: string) {
    return (type && PARAM_TYPE_LABELS[type]) || type || '-';
  }

  function getParamTypeColor(type?: MappingRuleTemplateParamType) {
    return (type && PARAM_TYPE_TAG_COLORS[type]) || 'default';
  }

  function formatParamValue(value?: string | number | string[]) {
    if (value === undefined || value === null || value === '') {
      return '-';
    }
    return Array.isArray(value) ? value.join('、') : String(value);
  }

  function getDefaultStrategyLabel(strategy?: MappingRuleTemplateDefaultStrategy | '') {
    return DEFAULT_STRATEGY_OPTIONS.find((item) => item.value === strategy)?.label || '-';
  }

  function handleClose() {
    emit('update:open', false);
  }
</script>

<style scoped lang="less">
  .rule-template-detail {
    min-width: 0;
  }

  /* Tabs 容器：参照 TaskViewModal 的 task-view__tabs */
  .rule-template-detail__tabs {
    min-width: 0;
  }

  .rule-template-detail__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 8px;
  }

  .rule-template-detail__meta {
    min-width: 0;
  }

  .rule-template-detail__hint {
    display: block;
    margin-top: 2px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .rule-template-detail__count {
    flex-shrink: 0;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  /* 基本信息分组：label 12px / 值 13px，参照 TaskViewModal 的分组 Descriptions 模式 */
  .rule-template-detail__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px 24px;
    margin: 0;
  }

  .rule-template-detail__grid div {
    min-width: 0;
  }

  .rule-template-detail__grid--full {
    grid-column: 1 / -1;
  }

  .rule-template-detail__grid dt {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .rule-template-detail__grid dd {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 2px 0 0;
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-size: 13px;
    line-height: 20px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .rule-template-detail__grid dd.is-mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Courier New', monospace;
    font-size: 12px;
  }

  /* 规则配置只读 JSON 块：等宽 + fill-subtle 底 + 可滚动 */
  .rule-template-detail__code {
    margin: 0;
    padding: 10px 12px;
    max-height: 320px;
    overflow: auto;
    border-radius: var(--sp-border-radius-medium);
    background: var(--sp-color-fill-subtle);
    color: var(--sp-color-text-secondary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Courier New', monospace;
    font-size: 12px;
    line-height: 20px;
    white-space: pre;
  }

  .rule-template-detail__code--empty {
    color: var(--sp-color-text-tertiary);
  }

  /* 模板参数只读表格：th/td 统一 12px */
  .rule-template-detail__table {
    width: 100%;
    border-collapse: collapse;
  }

  .rule-template-detail__table th {
    padding: 6px 8px;
    border-bottom: 1px solid var(--sp-color-border-weak);
    background: var(--sp-color-fill-subtle);
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    font-weight: 400;
    line-height: 18px;
    text-align: left;
    white-space: nowrap;
  }

  .rule-template-detail__table td {
    padding: 6px 8px;
    border-bottom: 1px solid var(--sp-color-border-weak);
    color: var(--sp-color-text-primary);
    font-size: 12px;
    line-height: 18px;
    vertical-align: top;
  }

  .rule-template-detail__table td.is-mono {
    color: var(--sp-color-text-secondary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Courier New', monospace;
  }

  .rule-template-detail__type-tag {
    margin: 0;
  }

  .rule-template-detail__options {
    display: block;
    max-width: 220px;
    overflow: hidden;
    color: var(--sp-color-text-secondary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Courier New', monospace;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .rule-template-detail__empty {
    margin: 0;
    padding: 12px;
    border-radius: var(--sp-border-radius-medium);
    background: var(--sp-color-fill-subtle);
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }
</style>
