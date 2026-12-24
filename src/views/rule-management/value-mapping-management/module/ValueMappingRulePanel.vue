<template>
  <section class="vm-rule-panel">
    <header class="vm-rule-panel__head">
      <div>
        <b>值映射规则管理</b>
        <span>规则编码可复制</span>
      </div>
      <button type="button" class="vm-rule-panel__close" aria-label="关闭规则管理" @click="emit('close')">×</button>
    </header>

    <div class="vm-rule-panel__actions">
      <SpAInputSearch v-model:value="keyword" placeholder="搜索规则名称 / 编码" allow-clear />
      <SpAButton color="primary" variant="solid" class="vm-rule-panel__create" @click="createRule">新建规则</SpAButton>
    </div>

    <div class="vm-rule-panel__list">
      <SpAEmpty v-if="filteredRules.length === 0" :description="keyword ? '没有匹配的值映射规则' : '暂无值映射规则'" />
      <article
        v-for="rule in filteredRules"
        v-else
        :key="rule.id"
        :class="['vm-rule-card', { 'is-active': String(activeRuleId) === String(rule.id) }]"
        @click="emit('select', rule.id)"
      >
        <div class="vm-rule-card__main">
          <b :title="rule.mappingName || '未命名规则'">{{ rule.mappingName || '未命名规则' }}</b>
          <span class="vm-rule-card__code" :title="String(rule.mappingCode || '')" @click.stop>
            <SpCopyText :text="String(rule.mappingCode || '')" />
          </span>
        </div>
        <SpATag class="vm-rule-card__status" :color="isEnabled(rule.status) ? 'success' : 'default'">
          {{ isEnabled(rule.status) ? '启用' : '停用' }}
        </SpATag>
        <div class="vm-rule-card__ops" @click.stop>
          <button type="button" class="vm-rule-card__link" @click="editRule(rule)">编辑</button>
          <SpAPopconfirm
            title="删除后该规则下的映射项将不可用，确定删除？"
            ok-text="删除"
            :ok-button-props="{ color: 'danger', variant: 'solid' }"
            @confirm="removeRule(rule)"
          >
            <button type="button" class="vm-rule-card__link is-danger">删除</button>
          </SpAPopconfirm>
        </div>
      </article>
    </div>

    <SpEditModal v-model:open="editVisible" :title="editTitle" :data="editParam" :config="editConfig" @event="handleEditEvent" />
  </section>
</template>

<script lang="ts" setup>
  import { computed, ref } from 'vue';
  import { message as Message } from 'antdv-next';
  import { useEventHandle } from '@sparkzxl/ui-components';
  import type { FormRecord } from '@/types';
  import { deleteById } from '@/api/value-mapping';
  import ruleEditConfig from './data-config-category.json';

  const props = defineProps<{
    rules: any[];
    activeRuleId?: string | number;
  }>();

  const emit = defineEmits<{
    (event: 'select', id: string | number): void;
    (event: 'changed'): void;
    (event: 'close'): void;
  }>();

  const keyword = ref('');
  const editVisible = ref(false);
  const editTitle = ref('新建值映射规则');
  const editParam = ref<Record<string, unknown>>({});
  const editConfig = ruleEditConfig as unknown as FormRecord;

  const isEnabled = (value: unknown) => value === true || value === 1 || value === 'true' || value === '1';
  const filteredRules = computed(() => {
    const keywordValue = keyword.value.trim().toLowerCase();
    if (!keywordValue) return props.rules;
    return props.rules.filter((item: any) => `${item.mappingName || ''} ${item.mappingCode || ''}`.toLowerCase().includes(keywordValue));
  });

  const createRule = () => {
    editTitle.value = '新建值映射规则';
    editParam.value = {};
    editVisible.value = true;
  };

  const editRule = (record: any) => {
    editTitle.value = `修改值映射规则【${record.mappingName}】`;
    editParam.value = { ...record };
    editVisible.value = true;
  };

  const removeRule = async (record: any) => {
    const data = await deleteById({ id: record.id });
    if (data) {
      Message.success('删除成功');
      emit('changed');
    } else {
      Message.error('删除失败');
    }
  };

  const handleEditEvent = useEventHandle({
    success: () => emit('changed'),
    afterClose: () => {
      editVisible.value = false;
      editParam.value = {};
    },
  });
</script>

<style lang="less" scoped>
  .vm-rule-panel {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    height: 100%;
    overflow: hidden;
    border: 1px solid var(--sp-color-border-default);
    border-radius: var(--sp-border-radius-large);
    background: var(--sp-color-surface-container);
  }

  .vm-rule-panel__head {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 12px;
    border-bottom: 1px solid var(--sp-color-border-default);
  }

  .vm-rule-panel__head b,
  .vm-rule-panel__head span {
    display: block;
  }

  .vm-rule-panel__head b {
    color: var(--sp-color-text-primary);
    font-size: 12px;
    line-height: 18px;
  }

  .vm-rule-panel__head span {
    margin-top: 2px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .vm-rule-panel__close {
    display: grid;
    flex: 0 0 auto;
    width: 24px;
    height: 24px;
    padding: 0;
    place-items: center;
    border: 0;
    border-radius: var(--sp-border-radius-base);
    color: var(--sp-color-text-tertiary);
    font-size: 18px;
    line-height: 1;
    background: transparent;
    cursor: pointer;

    &:hover {
      color: var(--sp-color-text-primary);
      background: var(--sp-color-fill-subtle);
    }
  }

  .vm-rule-panel__actions {
    display: grid;
    flex: 0 0 auto;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 7px;
    padding: 10px;
    border-bottom: 1px solid var(--sp-color-border-default);
  }

  .vm-rule-panel__create {
    height: 30px;
    padding: 0 8px;
    font-size: 12px;
  }

  .vm-rule-panel__list {
    display: grid;
    flex: 1 1 0;
    grid-auto-rows: min-content;
    gap: 2px;
    min-height: 0;
    padding: 7px;
    overflow-y: auto;
  }

  .vm-rule-card {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 2px 8px;
    min-width: 0;
    padding: 9px 10px;
    border-radius: var(--sp-border-radius-base);
    color: var(--sp-color-text-secondary);
    cursor: pointer;

    &:hover {
      background: var(--sp-color-fill-subtle);
    }

    &.is-active {
      background: var(--sp-primary-soft);
    }
  }

  .vm-rule-card__main {
    display: grid;
    min-width: 0;
  }

  .vm-rule-card__main b {
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-size: 12px;
    line-height: 18px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .vm-rule-card__code {
    min-width: 0;
    overflow: hidden;
    color: var(--sp-color-text-tertiary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 11px;
    line-height: 16px;
    text-overflow: ellipsis;
  }

  .vm-rule-card__status {
    grid-column: 2;
    grid-row: 1 / 3;
    align-self: center;
    margin-inline-end: 0;
  }

  .vm-rule-card__ops {
    position: absolute;
    top: 50%;
    right: 8px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding-left: 6px;
    opacity: 0;
    background: var(--sp-color-surface-container);
    transform: translateY(-50%);
    transition: opacity 0.15s ease;
    pointer-events: none;
  }

  .vm-rule-card.is-active .vm-rule-card__ops {
    background: var(--sp-primary-soft);
  }

  .vm-rule-card:hover .vm-rule-card__status {
    opacity: 0;
  }

  .vm-rule-card:hover .vm-rule-card__ops {
    opacity: 1;
    pointer-events: auto;
  }

  .vm-rule-card__link {
    padding: 0;
    border: 0;
    color: var(--sp-color-text-brand);
    font: inherit;
    font-size: 12px;
    background: transparent;
    cursor: pointer;

    &.is-danger {
      color: var(--sp-color-danger-action);
    }
  }
</style>
