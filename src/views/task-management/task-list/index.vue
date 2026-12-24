<template>
  <div class="task-list-page page-fill">
    <SpQueryForm v-model="queryParam" class="page-fixed" :config="queryFormConfig" @event="handleEvent" />
    <div class="task-list-table-host page-table-host">
      <SpTable
        v-model:page-param="pageParam"
        :scrollbar="true"
        auto-height="container"
        :data="tableData"
        :loading="loading"
        pagination
        :total="pageTotal"
        :config="tableConfig"
        @event="handleTableEvent"
      >
        <template #applicationTracer="{ record }">
          <span class="app-tracer">
            <span class="app-tracer__side">
              <i class="app-tracer__role is-source">源</i>
              <span class="app-tracer__name" :title="record.sourceAppName">{{ record.sourceAppName || '-' }}</span>
            </span>
            <SpIcon name="ArrowRightOutlined" class="app-tracer__arrow" />
            <span class="app-tracer__side">
              <i class="app-tracer__role is-target">目标</i>
              <span class="app-tracer__name is-end" :title="record.targetAppName">{{ record.targetAppName || '-' }}</span>
            </span>
          </span>
        </template>
        <template #transformChain="{ record }">
          <span class="task-transform-cell">
            <span class="task-transform-cell__count">{{ transformChainOf(record).length }}/4</span>
            <a class="task-transform-cell__link" @click="showTransform(record)">查看转换配置</a>
          </span>
        </template>
      </SpTable>
    </div>
    <TransformTaskEditModal :title="editFormTitle" :data="editParam" :open="editFormVisible" @event="handleEvent" />
    <TaskViewModal :data="viewParam" :open="viewFormVisible" @event="handleEvent" />
    <TaskTransformModal :data="transformParam" :open="transformVisible" @event="handleEvent" />
    <ImportWizard
      v-model:visible="importVisible"
      title="导入任务"
      entity-label="任务"
      action="/api/admin/transform-task/import"
      @success="fetchData"
    />
  </div>
</template>

<script lang="ts" setup>
  import type { TableRecord } from '@sparkzxl/shared-types';
  import { FormRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { page, deleteById, exportJson, refreshCache } from '@/api/task';
  import { message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/task.json';
  import ImportWizard from '@/components/import-wizard/index.vue';
  import TransformTaskEditModal from './module/TransformTaskEditModal.vue';
  import TaskViewModal from './module/TaskViewModal.vue';
  import TaskTransformModal from './module/TaskTransformModal.vue';

  const { loading, setLoading } = useLoading(true);
  const editFormTitle = ref('新建任务');
  const editFormVisible = ref(false);
  const viewFormVisible = ref(false);
  const viewParam = ref<Record<string, any>>({});
  const transformVisible = ref(false);
  const transformParam = ref<Record<string, any>>({});
  const importVisible = ref(false);
  const editParam = ref();
  const queryParam = ref({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const tableConfig = jsonConfig.tableConfig as TableRecord;
  const tableData = ref<any[]>([]);
  const pageTotal = ref<number>(0);
  const fetchData = async () => {
    setLoading(true);
    const pageData = await page(pageParam.value, queryParam.value);
    setLoading(false);
    tableData.value = pageData.records;
    pageTotal.value = Number.parseInt(pageData?.total ?? '0', 10) || 0;
  };
  fetchData();

  const addData = () => {
    editFormTitle.value = '新建任务';
    editParam.value = {};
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
    editFormTitle.value = '修改任务';
    editParam.value = { ...row };
    editFormVisible.value = true;
  };

  const viewData = (row: any) => {
    viewParam.value = { ...row };
    viewFormVisible.value = true;
  };

  const showTransform = (row: any) => {
    transformParam.value = { ...row };
    transformVisible.value = true;
  };

  const closeTransformModal = (visible: boolean) => {
    transformVisible.value = visible;
    if (!visible) {
      transformParam.value = {};
    }
  };

  // 转换配置聚合列：仅展示启用环节，标签带请求/响应侧别前缀（完整链路见「查看」详情）
  const transformChainOf = (row: any) => {
    const items: Array<{ label: string; color: string }> = [];
    const push = (enabled: unknown, side: string, label?: string, fallback?: string) => {
      const name = label || fallback || '-';
      if (enabled === true) items.push({ label: `${side}·${name}`, color: 'processing' });
    };
    push(row.requestTransform, '请求', row.requestTransformName, '数据转换');
    push(row.requestShouldReEncrypt, '请求', row.requestShouldReEncryptName, '加密');
    push(row.responseShouldReEncrypt, '响应', row.responseShouldReEncryptName, '加密');
    push(row.responseTransform, '响应', row.responseTransformName, '数据转换');
    return items;
  };

  const closeViewModal = (visible: boolean) => {
    viewFormVisible.value = visible;
    if (!visible) {
      viewParam.value = {};
    }
  };

  const uploadData = () => {
    importVisible.value = true;
  };

  const exportData = async () => {
    const loadingMsg = message.loading({ content: '正在导出，请稍候...', duration: 0 });
    try {
      await exportJson(queryParam.value);
      message.success('导出成功');
    } catch {
      message.error('导出失败');
    } finally {
      loadingMsg();
    }
  };

  const refreshCacheData = async () => {
    const loadingMsg = message.loading({ content: '正在刷新缓存，请稍候...', duration: 0 });
    try {
      await refreshCache({});
      message.success('缓存刷新成功');
    } catch {
      message.error('缓存刷新失败');
    } finally {
      loadingMsg();
    }
  };

  const search = () => {
    fetchData();
  };

  const closeEditModal = (visible: boolean) => {
    editFormVisible.value = visible;
    if (!visible) {
      editParam.value = {};
    }
  };

  const closeImportModal = (visible: boolean) => {
    importVisible.value = visible;
  };

  const handleEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    view: viewData,
    search,
    close: closeEditModal,
    viewClose: closeViewModal,
    transformClose: closeTransformModal,
    upload: uploadData,
    export: exportData,
    refreshCache: refreshCacheData,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    view: viewData,
    search: fetchData,
    close: closeImportModal,
    viewClose: closeViewModal,
    transformClose: closeTransformModal,
    upload: uploadData,
    export: exportData,
    refreshCache: refreshCacheData,
  });
</script>

<style scoped lang="less">
  /* PTable 规格（设计稿组件规格 L1023）：表头 50px、行高 48px、状态胶囊 */
  :deep(.ant-table-thead > tr > th) {
    height: 50px;
  }

  :deep(.ant-table-tbody > tr > td) {
    height: 48px;
  }

  /* 应用链路列：源/目标角色徽标 + 分色文本 */
  .app-tracer {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    max-width: 100%;
  }

  .app-tracer__side {
    display: inline-flex;
    flex: 0 1 auto;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }

  .app-tracer__role {
    flex: 0 0 auto;
    padding: 0 4px;
    color: var(--sp-color-text-secondary);
    font-size: 10px;
    font-style: normal;
    line-height: 16px;
    background: var(--sp-color-fill-pressed);
    border-radius: var(--sp-border-radius-base);
  }

  /* 目标侧青色系（palette @cyan-2 / @cyan-8；tokens 未导出 cyan CSS 变量，取裸值并注明来源） */
  .app-tracer__role.is-target {
    color: #07828b;
    background: #b7f4ec;
  }

  .app-tracer__name {
    overflow: hidden;
    max-width: 96px;
    color: var(--sp-color-text-secondary);
    font-size: 12px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .app-tracer__name.is-end {
    color: var(--sp-color-text-primary);
    font-weight: 600;
  }

  .app-tracer__arrow {
    flex: 0 0 auto;
    color: var(--sp-color-text-quaternary);
  }

  /* 转换配置列：计数 + 查看链接 */
  .task-transform-cell {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  .task-transform-cell__count {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .task-transform-cell__link {
    color: var(--sp-color-text-brand);
    cursor: pointer;

    &:hover {
      color: var(--sp-primary-5);
    }
  }

  /* 状态列（task.json 第 5 列）：方角 tag → 状态胶囊 */
  :deep(.ant-table-tbody > tr > td:nth-child(5) .ant-tag) {
    border-radius: 999px;
  }
</style>
