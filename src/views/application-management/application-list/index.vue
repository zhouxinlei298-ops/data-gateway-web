<template>
  <div class="app-list-page page-fill">
    <SpQueryForm v-model="queryParam" class="page-fixed" :config="queryFormConfig" @event="handleEvent" />
    <div class="app-list-table-host page-table-host">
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
        <template #appId="{ record }">
          <SpCopyText :text="record.appId" masked mask-type="appId" />
        </template>
      </SpTable>
    </div>
    <ApplicationEditModal v-model:open="editFormVisible" :data="createApplicationParam" @event="handleEvent" />
    <ApplicationDetailModal :open="detailFormVisible" :data="editParam" @event="handleEvent" />
    <ImportWizard
      v-model:visible="importVisible"
      title="导入应用配置"
      entity-label="应用"
      action="/api/admin/application/import"
      :extra-params="{ generateAppId: true }"
      @success="fetchData"
    />
  </div>
</template>

<script lang="ts" setup>
  import type { TableRecord } from '@sparkzxl/shared-types';
  import jsonConfig from '@/pageconfig/application.json';
  import { FormRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { page, exportJson, refreshCache } from '@/api/application';
  import { message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import ApplicationDetailModal from './module/ApplicationDetailModal.vue';
  import ApplicationEditModal from './module/ApplicationEditModal.vue';
  import ImportWizard from '@/components/import-wizard/index.vue';

  defineComponent({ ApplicationEditModal, ApplicationDetailModal });
  const { loading, setLoading } = useLoading(true);
  const editFormTitle = ref('新建角色');
  const editFormVisible = ref(false);
  const editParam = ref({});
  const detailFormVisible = ref(false);
  const importVisible = ref(false);

  const createApplicationParam = ref({});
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
    pageTotal.value = Number.parseInt(pageData.total, 10);
  };
  fetchData();

  const addData = () => {
    editFormTitle.value = '新建自建应用';
    editFormVisible.value = true;
  };

  const editData = (row: any) => {
    editParam.value = { ...row };
    detailFormVisible.value = true;
  };

  const search = () => {
    fetchData();
  };

  const closeModal = () => {
    if (editFormVisible.value) {
      editFormVisible.value = false;
    }
    if (detailFormVisible.value) {
      detailFormVisible.value = false;
    }
    if (importVisible.value) {
      importVisible.value = false;
    }
    editParam.value = {};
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

  const handleEvent = useEventHandle({
    add: addData,
    edit: editData,
    search,
    close: closeModal,
    upload: uploadData,
    export: exportData,
    refreshCache: refreshCacheData,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    edit: editData,
    search: fetchData,
    close: closeModal,
    upload: uploadData,
    export: exportData,
    refreshCache: refreshCacheData,
  });
</script>
