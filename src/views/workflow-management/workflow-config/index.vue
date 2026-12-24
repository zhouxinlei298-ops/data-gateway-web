<template>
  <div class="workflow-config-page page-fill">
    <SpQueryForm v-model="queryParam" class="page-fixed" :config="queryFormConfig" @event="handleEvent" />
    <div class="workflow-config-table-host page-table-host">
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
        <template #status="{ record }">
          <SpASwitch
            :model-value="record.status"
            :loading="statusSwitchingMap[String(record.id)]"
            @change="(checked) => toggleStatus(record, checked)"
          >
            <template #checkedChildren> 启用 </template>
            <template #unCheckedChildren> 禁用 </template>
          </SpASwitch>
        </template>
      </SpTable>
    </div>
    <SpAModal
      v-model:open="newVersionVisible"
      :title="'创建新版本'"
      title-align="start"
      :width="'min(640px, calc(100vw - 32px))'"
      ok-text="创 建"
      cancel-text="关 闭"
      :ok-button-props="{ loading: creatingVersion }"
      @ok="() => newVersionWorkflowId && createVersionByWorkflowId(newVersionWorkflowId)"
    >
      <SpSelectDS v-model="newVersionWorkflowId" placeholder="请选择要创建新版本的工作流" :datasource="newVersionDataSource" />
      <p style="margin: 12px 0 0; color: var(--sp-color-text-tertiary); font-size: 12px; line-height: 20px"
        >将基于所选工作流的当前配置创建一个新的草稿版本，创建后可自由修改配置。</p
      >
    </SpAModal>
    <SpEditModal
      v-model:open="editFormVisible"
      :title="editFormTitle"
      :data="editParam"
      :config="editFormConfig"
      @event="editModalHandleEvent"
    />
    <WorkflowConfigModal ref="workflowConfigModalRef" @refresh="fetchData" />
  </div>
</template>

<script setup lang="ts">
  import { computed, h, ref } from 'vue';
  import { message, Modal } from 'antdv-next';
  import { dataSourceManager, useLoading, useEventHandle } from '@sparkzxl/ui-components';
  import { FormRecord, TableRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import definitionConfig from '@/pageconfig/workflow-definition.json';
  import definitionEditConfig from './module/data-config.json';
  import {
    workflowDefinitionApi,
    clearWorkflowRouteCache,
    warmUpWorkflowRouteCache,
    createNewWorkflowVersion,
    updateWorkflowDefinitionStatus,
  } from '@/api/workflow';
  import WorkflowConfigModal from './components/WorkflowConfigModal.vue';

  const definitionItem = {
    addTitle: '新建工作流定义',
    editTitle: '修改工作流定义',
    config: definitionConfig,
    api: workflowDefinitionApi,
    defaults: { version: 1, orchestrationEnabled: false },
  };

  const { loading, setLoading } = useLoading(true);
  const queryParam = ref<Record<string, unknown>>({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const tableData = ref<any[]>([]);
  const pageTotal = ref<number>(0);
  const editFormVisible = ref(false);
  const editFormTitle = ref(definitionItem.addTitle);
  const editParam = ref<Record<string, unknown>>({});
  const workflowConfigModalRef = ref<InstanceType<typeof WorkflowConfigModal>>();
  const statusSwitchingMap = ref<Record<string, boolean>>({});

  const queryFormConfig = computed(() => definitionItem.config.queryForm as unknown as FormRecord);
  const tableConfig = computed(() => definitionItem.config.tableConfig as unknown as TableRecord);
  const editFormConfig = computed(() => definitionEditConfig as unknown as FormRecord);

  const fetchData = async () => {
    setLoading(true);
    try {
      const pageData = await definitionItem.api.page(pageParam.value, queryParam.value);
      tableData.value = pageData.records || [];
      pageTotal.value = Number.parseInt(pageData.total, 10);
    } finally {
      setLoading(false);
    }
  };

  const addData = () => {
    editFormTitle.value = definitionItem.addTitle;
    editParam.value = { ...definitionItem.defaults };
    editFormVisible.value = true;
  };

  const editData = (row: any) => {
    if (row.status === true) {
      message.warning('已启用的工作流不能编辑，请创建新版本后修改');
      return;
    }
    editFormTitle.value = definitionItem.editTitle;
    editParam.value = { ...definitionItem.defaults, ...row };
    editFormVisible.value = true;
  };

  const configureWorkflow = (row: any) => {
    workflowConfigModalRef.value?.open(row);
  };

  // 创建新版本：工具栏入口（弹框选择工作流）；行内入口（若保留）直接基于该行创建
  const newVersionVisible = ref(false);
  const newVersionWorkflowId = ref<string | undefined>(undefined);
  const creatingVersion = ref(false);
  // 选项带版本号 tag（SelectDS 下拉选项渲染蓝色 SpATag，版本信息更醒目）
  const newVersionDataSource = computed(() =>
    dataSourceManager.createStaticSource(
      tableData.value.map((item) => ({
        key: String(item.id),
        label: item.workflowName,
        value: String(item.id),
        tag: `v${item.version}`,
      })),
    ),
  );
  const openNewVersionModal = () => {
    newVersionWorkflowId.value = undefined;
    newVersionVisible.value = true;
  };
  const createNewVersionData = (row?: any) => {
    if (row?.id) {
      createVersionByWorkflowId(row.id);
      return;
    }
    openNewVersionModal();
  };
  const createVersionByWorkflowId = async (workflowId: string | number) => {
    creatingVersion.value = true;
    try {
      const newId = await createNewWorkflowVersion({ id: workflowId });
      if (newId) {
        message.success('新版本创建成功');
        newVersionVisible.value = false;
        await fetchData();
      }
    } finally {
      creatingVersion.value = false;
    }
  };

  const normalizeValidationResult = (result: any) => {
    const data = result?.result || result?.data || result || {};
    return {
      passed: Boolean(data.passed),
      summary: data.summary,
      errors: Array.isArray(data.errors) ? data.errors : [],
      warnings: Array.isArray(data.warnings) ? data.warnings : [],
    };
  };

  const showValidationErrors = (summary: string, errors: string[]) => {
    Modal.error({
      title: summary || '工作流启用失败',
      content: () =>
        h(
          'ul',
          { style: 'margin: 0; padding-left: 18px;' },
          errors.length ? errors.map((item) => h('li', item)) : [h('li', '请检查工作流配置后重试')],
        ),
    });
  };

  const toggleStatus = async (row: any, checked: string | number | boolean) => {
    if (!row.id) {
      message.warning('工作流ID不能为空');
      return;
    }
    const nextStatus = checked === true;
    const rowId = String(row.id);
    statusSwitchingMap.value = { ...statusSwitchingMap.value, [rowId]: true };
    try {
      const result = normalizeValidationResult(await updateWorkflowDefinitionStatus({ id: row.id, status: nextStatus }));
      if (result.passed) {
        message.success(nextStatus ? '启用成功' : '禁用成功');
      } else {
        showValidationErrors(result.summary, result.errors);
      }
      await fetchData();
    } finally {
      const rest = { ...statusSwitchingMap.value };
      delete rest[rowId];
      statusSwitchingMap.value = rest;
    }
  };

  const deleteData = async (row: any) => {
    if (row.status === true) {
      message.warning('已启用的工作流不能删除，请创建新版本后操作');
      return;
    }
    const data = await definitionItem.api.deleteById({ id: row.id });
    if (data) {
      message.success('删除成功');
      await fetchData();
    } else {
      message.error({ content: '删除失败', duration: 2 });
    }
  };

  const search = () => {
    pageParam.value = { ...pageParam.value, current: 1 };
    fetchData();
  };

  const closeModal = () => {
    editFormVisible.value = false;
    editParam.value = {};
  };

  const clearCache = async () => {
    const data = await clearWorkflowRouteCache();
    if (data) {
      message.success('路由缓存已清除');
    } else {
      message.error({ content: '路由缓存清除失败', duration: 2 });
    }
  };

  const warmUp = async (row: any) => {
    const data = await warmUpWorkflowRouteCache({ id: row.id });
    if (data) {
      message.success('路由缓存预热成功');
    } else {
      message.error({ content: '路由缓存预热失败', duration: 2 });
    }
  };

  const handleEvent = useEventHandle({
    add: addData,
    edit: editData,
    configure: configureWorkflow,
    createNewVersion: createNewVersionData,
    delete: deleteData,
    clearCache,
    warmUp,
    search,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    edit: editData,
    configure: configureWorkflow,
    createNewVersion: createNewVersionData,
    delete: deleteData,
    clearCache,
    warmUp,
    search: fetchData,
  });

  const editModalHandleEvent = useEventHandle({
    success: search,
    afterClose: closeModal,
  });

  fetchData();
</script>
