<template>
  <div class="api-list-page page-fill">
    <!-- 查询表单默认收起：关闭展开偏好持久化，避免历史展开选择覆盖默认收起态 -->
    <SpQueryForm v-model="queryParam" class="page-fixed" :config="queryFormConfig" @event="handleEvent" />
    <div class="api-list-table-host page-table-host">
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
    <SpEditModal v-model:open="editFormVisible" :title="editFormTitle" :data="editParam" :config="editFormConfig" @event="handleEvent" />
    <ApiDetailModal :data="detailParam" :open="detailFormVisible" @event="handleEvent" />
    <ImportWizard
      v-model:visible="importVisible"
      title="导入资源配置"
      entity-label="数据资源"
      action="/api/admin/api/import"
      @success="fetchData"
    />
  </div>
</template>

<script setup lang="ts">
  import type { TableRecord } from '@sparkzxl/shared-types';
  import { computed, onMounted } from 'vue';
  import { FormRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { page, deleteById, exportJson, refreshCache } from '@/api/api';
  import { message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/api.json';
  import generateApiInitFormModel from '@/types/ApiFormModel';
  import ImportWizard from '@/components/import-wizard/index.vue';
  import ApiDetailModal from './module/ApiDetailModal.vue';
  // 导入模块配置处理器
  import { resolveDependencies } from './module/data-handlers';
  import dataConfig from './module/data-config.json';

  const { loading, setLoading } = useLoading(true);
  const editFormTitle = ref('新建资源');
  const editFormVisible = ref(false);
  const detailFormVisible = ref(false);
  const importVisible = ref(false);
  const editParam = ref(generateApiInitFormModel());
  const detailParam = ref(generateApiInitFormModel());
  const queryParam = ref({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const tableConfig = jsonConfig.tableConfig as TableRecord;

  const editFormConfig = computed(() =>
    resolveDependencies(dataConfig as unknown as FormRecord, editParam.value, (model) => {
      editParam.value = {
        ...editParam.value,
        ...model,
        requestDataSchemaTemplateCode: null,
        responseResultSchemaTemplateCode: null,
        responseDataSchemaTemplateCode: null,
      };
    }),
  );

  const tableData = ref<any[]>([]);
  const pageTotal = ref<number>(0);

  const fetchData = async () => {
    setLoading(true);
    const pageData = await page(pageParam.value, queryParam.value);
    setLoading(false);
    tableData.value = pageData.records;
    pageTotal.value = Number.parseInt(pageData.total, 10);
  };
  onMounted(() => {
    fetchData();
  });

  const addData = () => {
    editFormTitle.value = '新建资源';
    editFormVisible.value = true;
    editParam.value = generateApiInitFormModel();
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
    detailFormVisible.value = true;
    detailParam.value = row;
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

  const closeModal = () => {
    editFormVisible.value = false;
    detailFormVisible.value = false;
    importVisible.value = false;
    editParam.value = generateApiInitFormModel();
    detailParam.value = generateApiInitFormModel();
  };

  const handleEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    success: search,
    search,
    close: closeModal,
    afterClose: closeModal,
    upload: uploadData,
    export: exportData,
    refreshCache: refreshCacheData,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    success: search,
    search: fetchData,
    close: closeModal,
    afterClose: closeModal,
    upload: uploadData,
    export: exportData,
    refreshCache: refreshCacheData,
  });
</script>
