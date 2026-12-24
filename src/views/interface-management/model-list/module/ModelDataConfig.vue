<template>
  <!-- C2 重设计：原左侧「结构摘要」列已移除，模型级摘要与统计上移到弹窗顶部摘要条（DetailSummaryHeader） -->
  <div class="contract-workbench">
    <section class="contract-field-panel">
      <aside class="contract-field-tree" aria-label="字段结构树">
        <div class="contract-field-tree__header">
          <span>字段结构</span>
          <span>共 {{ pageTotal }} 项</span>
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
            <span class="contract-field-main__title">字段明细</span>
            <span class="contract-field-main__hint">字段名称、类型、必填与路径同时可见</span>
          </div>
          <span class="contract-field-main__count">当前页 {{ tableData.length }} 项</span>
        </div>
        <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
        <SpTable
          v-model:page-param="pageParam"
          :scrollbar="true"
          :scroll="tableScroll"
          :data="tableData"
          :loading="loading"
          pagination
          :total="pageTotal"
          :config="tableConfig"
          @event="handleTableEvent"
        />
      </div>
    </section>
  </div>
  <SpEditModal v-model:open="editFormVisible" :title="editFormTitle" :data="editParam" :config="editFormConfig" @event="handleEvent" />
  <TenantScopeModal v-model:open="tenantScopeVisible" :tenants="tenantScopeList" />
</template>

<script lang="ts" setup>
  import type { TableRecord } from '@sparkzxl/shared-types';
  import { computed, onMounted } from 'vue';
  import { PageParam } from '@/types/global';
  import jsonConfig from '@/pageconfig/model-data.json';
  import editConfig from './data-config-model-data.json';
  import { FormRecord } from '@/types';
  import { deleteById, page } from '@/api/model-data';
  import { message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import { resolveDependencies } from './data-handlers';
  import TenantScopeModal from './TenantScopeModal.vue';

  const props = defineProps({
    visible: {
      type: Boolean,
      required: true,
      default: () => false,
    },
    data: {
      type: Object,
      required: false,
      default: () => {
        return {};
      },
    },
  });

  const tableScroll = {
    x: 1120,
    y: Math.max(220, Math.min(380, window.innerHeight - 420)),
  };

  const { loading, setLoading } = useLoading(true);
  const modelData = ref<any>({
    modelId: null,
    modelName: null,
  });
  const queryParam = ref<any>({
    modelId: null,
  });
  const editFormTitle = ref('新建模型数据');
  const editFormVisible = ref(false);
  const editFormConfig = ref();
  const editParam = ref<any>({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const tableConfig = jsonConfig.tableConfig as TableRecord;
  const tableData = ref<any[]>([]);
  const allFieldRows = ref<any[]>([]);
  const pageTotal = ref<number>(0);
  const tenantScopeVisible = ref(false);
  const tenantScopeList = ref<any[]>([]);

  const fieldSourceRows = computed(() => (allFieldRows.value.length ? allFieldRows.value : tableData.value));

  interface FieldTreeNode {
    key: string;
    depth: number;
    fieldCode: string;
    fieldName: string;
    fieldPath: string;
    fieldType: string;
    children: FieldTreeNode[];
  }

  const normalizeFieldPath = (path: unknown) => {
    const value = String(path || '').trim();
    if (!value) {
      return '';
    }
    return value.replace(/^\$\./, '').replace(/^\/+/, '').replace(/\./g, '/').replace(/\/+/g, '.');
  };

  const fieldTreeRows = computed(() => {
    const roots = new Map<string, FieldTreeNode>();
    fieldSourceRows.value.forEach((row) => {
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

  onMounted(() => {
    editFormConfig.value = resolveDependencies(editConfig as unknown as FormRecord);
  });

  const fetchData = async () => {
    setLoading(true);
    queryParam.value.modelId = modelData.value.id as string;
    const [pageData, fieldSummary] = await Promise.all([
      page(pageParam.value, queryParam.value),
      page({ current: 1, size: pageParam.value.size }, queryParam.value).catch(() => null),
    ]);
    tableData.value = pageData.records;
    pageTotal.value = Number.parseInt(pageData.total, 10);
    allFieldRows.value = fieldSummary?.records?.length ? fieldSummary.records : pageData.records;
    setLoading(false);
  };
  const addData = () => {
    editFormTitle.value = '新建模型数据';
    editParam.value = {
      modelId: modelData.value.id,
      modelName: modelData.value.name,
      modelTypeName: modelData.value.typeName,
    };
    editFormVisible.value = true;
  };
  const deleteData = async (row: any) => {
    const data = await deleteById({ id: row.id });
    if (data) {
      message.success('删除成功');
      await fetchData();
    } else {
      message.error({
        content: '删除失败',
        duration: 2,
      });
    }
  };
  const editData = (row: any) => {
    editFormTitle.value = '修改模型数据';
    editParam.value = { ...row };
    editParam.value.modelId = modelData.value.id;
    editParam.value.modelName = modelData.value.name;
    editParam.value.modelTypeName = modelData.value.typeName;
    editFormVisible.value = true;
  };
  const viewTenantScope = (row: any) => {
    tenantScopeList.value = Array.isArray(row?.tenantScopeList) ? row.tenantScopeList : [];
    tenantScopeVisible.value = true;
  };
  const search = () => {
    fetchData();
  };
  const closeModal = () => {
    editFormVisible.value = false;
    editParam.value = {};
  };
  const handleEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    viewTenantScope,
    success: search,
    search,
    close: closeModal,
    afterClose: closeModal,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    viewTenantScope,
    success: search,
    search: fetchData,
    close: closeModal,
    afterClose: closeModal,
  });
  watch(
    () => props.data,
    (newVal) => {
      if (newVal) {
        modelData.value = newVal;
      }
    },
    {
      immediate: true,
    },
  );
  watch(
    () => props.visible,
    (newVal) => {
      if (newVal) {
        fetchData();
      }
    },
    {
      immediate: true,
    },
  );
</script>

<style scoped lang="less">
  .contract-workbench {
    display: flex;
    gap: 12px;
    height: 100%;
    min-height: 470px;
    min-width: 0;
  }

  .contract-field-tree__header,
  .contract-field-main__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .contract-field-main__title {
    color: var(--sp-color-text-primary);
    font-size: 14px;
    font-weight: 600;
  }

  .contract-field-panel {
    display: flex;
    flex: 1 1 0;
    gap: 12px;
    min-width: 0;
    min-height: 0;
  }

  .contract-field-tree {
    flex: 0 0 auto;
    width: 216px;
    min-height: 0;
    padding: 12px 10px;
    overflow: auto;
    border: 1px solid var(--sp-color-border-default);
    border-radius: var(--sp-border-radius-large);
    background: var(--sp-color-surface-container);
  }

  .contract-field-tree__header {
    padding: 0 4px 10px;
    border-bottom: 1px solid var(--sp-color-border-weak);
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
    margin-bottom: 10px;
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
      width: 100%;
    }

    .contract-field-panel {
      flex: none;
      flex-direction: column;
    }

    .contract-field-main {
      flex: none;
      min-height: 420px;
      overflow: visible;
    }
  }
</style>
