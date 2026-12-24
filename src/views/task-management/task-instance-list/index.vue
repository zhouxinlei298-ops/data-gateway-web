<template>
  <div class="task-instance-page page-fill">
    <SpQueryForm v-model="queryParam" class="page-fixed" :config="queryFormConfig" @event="handleEvent" />
    <div class="task-instance-table-host page-table-host">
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
        <template #instance="{ record }">
          <div class="task-instance-cell">
            <code class="task-instance-cell__id" :title="String(record.id ?? '-')">{{ record.id ?? '-' }}</code>
            <span class="task-instance-cell__sub" :title="record.taskName || ''">{{ record.taskName || '-' }}</span>
          </div>
        </template>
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
        <template #status="{ record }">
          <SpStatusTag
            :bordered="false"
            :value="Number(record.status)"
            :map="{
              4: { text: record.statusName || '失败', color: 'error' },
              3: { text: record.statusName || '成功', color: 'success' },
              2: { text: record.statusName || '处理中', color: 'processing' },
              1: { text: record.statusName || '待处理', color: '' },
            }"
          />
        </template>
      </SpTable>
    </div>
    <TaskInstanceEditModal v-model:open="editFormVisible" :title="editFormTitle" :data="editParam" readonly @event="handleEvent" />
    <TaskInstanceExecutorModal :title="editFormTitle" :data="editParam" :open="executeFormVisible" @event="handleEvent" />
    <TaskInstanceLogModal :data="editParam" :open="logFormVisible" @event="handleEvent" />
  </div>
</template>

<script setup lang="ts">
  import type { TableRecord } from '@sparkzxl/shared-types';
  import { onMounted } from 'vue';
  import { FieldRecord, FormRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { page, deleteById } from '@/api/task-instance';
  import { message } from 'antdv-next';
  import { useEventHandle, useLoading, queryFormFieldInitializers } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/task-instance.json';
  import TaskInstanceEditModal from './module/TaskInstanceEditModal.vue';
  import TaskInstanceExecutorModal from './module/TaskInstanceExecutorModal.vue';
  import TaskInstanceLogModal from './module/TaskInstanceLogModal.vue';

  const { loading, setLoading } = useLoading(true);

  const editFormTitle = ref('新建任务');
  const editFormVisible = ref(false);
  const executeFormVisible = ref(false);
  const logFormVisible = ref(false);
  const editParam = ref();
  const queryParam = ref({
    id: null,
    taskId: null,
    sourceDecryptData: null,
    requestUrl: null,
    status: null as number | null,
    // 首查与表单显示一致：从同一份配置初始化日期范围（today - rangeDays ~ today），
    // 避免 SpQueryForm「挂载阶段不回写 modelValue」契约导致首查缺日期条件。
    monthRange: queryFormFieldInitializers.date_mark_range_select!(
      (jsonConfig.queryForm as unknown as FormRecord).fieldList.find((field) => field.fieldCode === 'monthRange') as FieldRecord,
    ),
  });
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  onMounted(() => {
    fetchData();
  });
  const tableConfig = jsonConfig.tableConfig as TableRecord;
  const tableData = ref<any[]>([]);
  const pageTotal = ref<number>(0);
  const fetchData = async () => {
    setLoading(true);
    try {
      const pageData = await page(pageParam.value, queryParam.value);
      // 分页兜底：当前页超出总页数（如重试/删除后末页数据变化）时回退第 1 页重拉，避免列表显示为空
      const total = Number.parseInt(pageData.total, 10);
      const records = pageData.records || [];
      if (records.length === 0 && total > 0 && pageParam.value.current > 1) {
        setLoading(false);
        pageParam.value = { ...pageParam.value, current: 1 };
        return fetchData();
      }
      tableData.value = records;
      pageTotal.value = total;
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const addData = () => {
    editFormTitle.value = '新建任务实例';
    editFormVisible.value = true;
  };
  const deleteData = async (row: any) => {
    const data = await deleteById({ id: row.id, month: row.month });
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
    editFormTitle.value = '任务实例详情';
    editParam.value = { ...row };
    editFormVisible.value = true;
  };
  const executeData = (row: any) => {
    editFormTitle.value = '执行任务实例';
    editParam.value = { ...row };
    executeFormVisible.value = true;
  };
  const logData = (row: any) => {
    editParam.value = { ...row };
    logFormVisible.value = true;
  };
  const search = () => {
    fetchData();
  };
  const closeModal = (data: any) => {
    editFormVisible.value = data;
    executeFormVisible.value = data;
    logFormVisible.value = data;
    editParam.value = {};
  };
  const handleEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    executeData,
    logData,
    search,
    close: closeModal,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    executeData,
    logData,
    search: fetchData,
    close: closeModal,
  });
</script>

<style scoped lang="less">
  /* SpTable 是多根组件（无根类），必须用包裹 div 提供确定高度宿主，
      PTable auto-height="container" 从 ptable-body 向上实测该宿主底边 */

  /* 实例列两行结构：实例编号（等宽主行）+ 任务名（subline），对齐审计 Pattern u-table-subline */
  .task-instance-cell {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .task-instance-cell__id {
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 13px;
    font-weight: 600;
    line-height: 20px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .task-instance-cell__sub {
    overflow: hidden;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* 应用链路列：源/目标角色徽标 + 分色文本（对齐任务管理列表 app-tracer） */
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

  /* 状态列（task-instance.json 状态列）：与任务列表一致的状态胶囊 */
  :deep(.ant-table-tbody > tr > td:nth-child(3) .ant-tag) {
    border-radius: 999px;
  }
</style>
