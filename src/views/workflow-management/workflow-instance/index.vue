<template>
  <div class="workflow-instance-page page-fill">
    <SpQueryForm v-model="queryParam" class="page-fixed" :config="queryFormConfig" @event="handleEvent" />
    <div class="workflow-instance-table-host page-table-host">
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
      />
    </div>
    <WorkflowInstanceDetailModal :data="detailParam" :open="detailVisible" @event="handleDetailEvent" />
    <TaskInstanceDetailLogModal :data="taskInstanceParam" :open="taskInstanceVisible" @event="handleTaskInstanceEvent" />
  </div>
</template>

<script setup lang="ts">
  import type { TableRecord } from '@sparkzxl/shared-types';
  import { ref } from 'vue';
  import { useLoading, useEventHandle } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/workflow-instance.json';
  import { FormRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { pageWorkflowInstance } from '@/api/workflow';
  import WorkflowInstanceDetailModal from './module/WorkflowInstanceDetailModal.vue';
  import TaskInstanceDetailLogModal from '@/views/task-management/task-instance-list/module/TaskInstanceDetailLogModal.vue';

  const { loading, setLoading } = useLoading(true);
  const queryParam = ref<Record<string, unknown>>({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const tableConfig = jsonConfig.tableConfig as TableRecord;
  const tableData = ref<any[]>([]);
  const pageTotal = ref<number>(0);
  const detailVisible = ref(false);
  const detailParam = ref<any>({});
  const taskInstanceVisible = ref(false);
  const taskInstanceParam = ref<any>({});

  const fetchData = async () => {
    setLoading(true);
    try {
      const pageData = await pageWorkflowInstance(pageParam.value, queryParam.value);
      tableData.value = pageData.records || [];
      pageTotal.value = Number.parseInt(pageData.total, 10);
    } finally {
      setLoading(false);
    }
  };

  fetchData();

  const search = () => {
    pageParam.value = { ...pageParam.value, current: 1 };
    fetchData();
  };

  const detail = (row: any) => {
    detailParam.value = { ...row };
    detailVisible.value = true;
  };

  const closeDetail = (visible: boolean) => {
    detailVisible.value = visible;
    detailParam.value = {};
  };

  const viewTaskInstance = (data: any) => {
    taskInstanceParam.value = data;
    taskInstanceVisible.value = true;
  };

  const closeTaskInstance = (visible: boolean) => {
    taskInstanceVisible.value = visible;
    taskInstanceParam.value = {};
  };

  const handleEvent = useEventHandle({
    search,
    detail,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    search: fetchData,
    detail,
  });
  const handleDetailEvent = useEventHandle({
    close: closeDetail,
    viewTaskInstance,
  });
  const handleTaskInstanceEvent = useEventHandle({
    close: closeTaskInstance,
  });
</script>
