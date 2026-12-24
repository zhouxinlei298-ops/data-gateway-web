<template>
  <!-- 契约字段工作台（字段结构树 + 字段明细两栏）。
       C1 重设计：原左侧「结构摘要」列已移除，接口/模型级摘要与统计上移到弹窗顶部摘要条（DetailSummaryHeader）。
       请求字段 / 请求 Header / 响应字段 / 模型字段 四个 Tab 共用本骨架。 -->
  <div class="contract-workbench">
    <aside class="contract-field-tree" aria-label="字段结构树">
      <div class="contract-field-tree__header">
        <span>字段结构</span>
        <span>共 {{ fieldRows.length }} 项</span>
      </div>
      <div v-if="fieldTreeRows.length" class="contract-field-tree__body" role="tree">
        <div
          v-for="node in fieldTreeRows"
          :key="node.key"
          class="contract-field-tree__node"
          role="treeitem"
          :aria-level="node.depth + 1"
          :style="{ paddingLeft: `${node.depth * 14}px` }"
        >
          <span class="contract-field-tree__branch" aria-hidden="true">{{ node.depth ? '└' : '·' }}</span>
          <span class="contract-field-tree__name" :title="`${node.fieldName} ${node.fieldPath}`">{{ node.fieldName }}</span>
          <SpATag v-if="node.fieldType" class="contract-field-tree__type">{{ node.fieldType }}</SpATag>
        </div>
      </div>
      <SpEmptyState v-else title="暂无字段结构" compact />
    </aside>

    <div class="contract-field-main">
      <div class="contract-field-main__header">
        <div>
          <span class="contract-field-main__title">{{ fieldTitle }}</span>
          <span class="contract-field-main__hint">{{ fieldHint }}</span>
        </div>
        <span class="contract-field-main__count">当前页 {{ currentCount }} 项</span>
      </div>
      <slot name="filters" />
      <slot name="table" />
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed } from 'vue';

  interface FieldRow {
    fieldCode?: string;
    fieldName?: string;
    fieldPath?: string;
    fieldType?: string;
    dataTypeName?: string;
    required?: boolean | number | string;
    requiredName?: string;
  }

  const props = withDefaults(
    defineProps<{
      fieldTitle: string;
      fieldHint?: string;
      fieldRows: FieldRow[];
      currentCount: number;
    }>(),
    {
      fieldHint: '',
    },
  );

  const normalizeFieldPath = (path: unknown) => {
    const value = String(path || '').trim();
    if (!value) {
      return '';
    }
    return value.replace(/^\$\./, '').replace(/^\/+/, '').replace(/\./g, '/').replace(/\/+/g, '.');
  };

  interface FieldTreeNode {
    key: string;
    depth: number;
    fieldCode: string;
    fieldName: string;
    fieldPath: string;
    fieldType: string;
    children: FieldTreeNode[];
  }

  const fieldTreeRows = computed(() => {
    const roots = new Map<string, FieldTreeNode>();
    props.fieldRows.forEach((row) => {
      const path = normalizeFieldPath(row?.fieldPath || row?.fieldCode);
      const segments = path.split('.').filter(Boolean);
      if (!segments.length) {
        return;
      }
      let siblings = roots;
      let parent: FieldTreeNode | undefined;
      segments.forEach((segment, index) => {
        const key = segments.slice(0, index + 1).join('.');
        let node = siblings.get(key);
        if (!node) {
          node = {
            key,
            depth: index,
            fieldCode: segment,
            fieldName: segment,
            fieldPath: `/${segments.slice(0, index + 1).join('/')}`,
            fieldType: '',
            children: [],
          };
          siblings.set(key, node);
          parent?.children.push(node);
        }
        if (index === segments.length - 1) {
          node.fieldCode = row?.fieldCode || segment;
          node.fieldName = row?.fieldName || node.fieldCode;
          node.fieldPath = row?.fieldPath || node.fieldPath;
          node.fieldType = row?.fieldType || row?.dataTypeName || '';
        }
        parent = node;
        siblings = new Map(node.children.map((child) => [child.key, child]));
      });
    });
    const flatten = (nodes: FieldTreeNode[]): FieldTreeNode[] => nodes.flatMap((node) => [node, ...flatten(node.children)]);
    return flatten(Array.from(roots.values()));
  });
</script>

<style scoped lang="less">
  .contract-workbench {
    display: flex;
    gap: 12px;
    height: 100%;
    min-height: 410px;
    min-width: 0;
  }

  .contract-field-tree {
    flex: 0 1 196px;
    min-height: 0;
    overflow: auto;
    min-width: 148px;
    padding: 12px 10px;
    background: var(--sp-color-surface-container);
    border: 1px solid var(--sp-color-border-default);
    border-radius: var(--sp-border-radius-large);
  }

  .contract-field-tree__header,
  .contract-field-main__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .contract-field-tree__header {
    padding: 0 4px 10px;
    border-bottom: 1px solid var(--sp-color-border-default);
    color: var(--sp-color-text-primary);
    font-size: 13px;
    font-weight: 600;
  }

  .contract-field-tree__header span:last-child {
    color: var(--sp-color-text-tertiary);
    font-size: 11px;
    font-weight: 400;
  }

  .contract-field-tree__body {
    padding-top: 8px;
  }

  .contract-field-tree__node {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    min-height: 30px;
    padding-right: 4px;
    color: var(--sp-color-text-secondary);
    font-size: 12px;
  }

  .contract-field-tree__branch {
    flex: 0 0 auto;
    color: var(--sp-color-text-quaternary);
    font-family: monospace;
  }

  .contract-field-tree__name {
    flex: 1 1 auto;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .contract-field-tree__type {
    flex: 0 0 auto;
    margin-inline-end: 0;
    font-size: 10px;
    line-height: 18px;
  }

  .contract-field-main {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
  }

  .contract-field-main__header {
    flex: 0 0 auto;
    margin-bottom: 8px;
  }

  .contract-field-main__title {
    color: var(--sp-color-text-primary);
    font-size: 14px;
    font-weight: 600;
  }

  .contract-field-main__hint {
    margin-left: 8px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .contract-field-main__count {
    flex: 0 0 auto;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  @media (max-width: 900px) {
    .contract-workbench {
      flex-direction: column;
      height: 100%;
      min-height: 0;
      overflow: auto;
    }

    .contract-field-tree {
      flex: none;
      width: 100%;
    }

    .contract-field-main {
      flex: none;
      min-height: 420px;
      overflow: visible;
    }
  }
</style>
