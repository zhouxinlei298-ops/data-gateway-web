<template>
  <div>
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
    <SpEditModal v-model:open="editFormVisible" :title="editFormTitle" :data="editParam" :config="editFormConfig" @event="handleEvent" />
    <ModelDetailModal :data="detailParam" :open="detailFormVisible" @event="handleEvent" />
    <SpImportModal
      v-model:visible="importVisible"
      title="导入数据模型配置"
      action="/api/admin/model/import"
      :extra-params="importData"
      @success="fetchData"
    >
      <template #extra-params>
        <ImportModeField v-model="importData.importMode" entity-label="数据模型" />
        <div v-if="importData.importMode === 'FULL_COVER'" class="model-import-full-cover-confirm" role="alert">
          <p>
            全量覆盖将删除全局数据模型目录中未出现在导入文件里的全部数据模型 （当前共
            <b>{{ globalModelCount ?? '…' }}</b> 个）及其数据元与租户范围，操作不可恢复。
          </p>
          <p>数据模型为全局定义，删除影响所有租户；建议先导出备份，并确认导入文件完整。</p>
        </div>
      </template>
    </SpImportModal>
    <TenantScopeModal v-model:open="tenantScopeVisible" :tenants="tenantScopeList" />
  </div>
</template>

<script setup lang="ts">
  import type { TableRecord } from '@sparkzxl/shared-types';
  import { onMounted, watch } from 'vue';
  import { FormRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { page, deleteById, exportJson, refreshCache } from '@/api/model';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/model.json';
  import { message } from 'antdv-next';
  import ModelDetailModal from './module/ModelDetailModal.vue';
  import TenantScopeModal from './module/TenantScopeModal.vue';
  import generateApiInitModel from '@/types/ApiModel';
  import ImportModeField from '@/components/import-mode-field/index.vue';
  // 导入模块配置处理器
  import { resolveDependencies } from './module/data-handlers';
  import dataConfig from './module/data-config.json';

  const tableScroll = {
    y: (window.innerHeight * (100 - 55)) / 100,
  };
  const { loading, setLoading } = useLoading(false);
  const editFormTitle = ref('新建数据模型');
  const editFormVisible = ref(false);
  const detailFormVisible = ref(false);
  const importVisible = ref(false);
  const editParam = ref({});
  const detailParam = ref(generateApiInitModel());
  const importData = ref<{ importMode: 'FULL_COVER' | 'UPDATE_COVER' }>({
    importMode: 'UPDATE_COVER',
  });
  // 全量覆盖为全局破坏性操作（W-01）：选择时展示将删除的全局模型数量供确认
  const globalModelCount = ref<number | null>(null);
  const fetchGlobalModelCount = async () => {
    try {
      const pageData = await page({ current: 1, size: 1 }, {});
      globalModelCount.value = Number.parseInt(pageData.total, 10);
    } catch {
      globalModelCount.value = null;
    }
  };
  watch(
    () => importData.value.importMode,
    (mode) => {
      if (mode === 'FULL_COVER') {
        void fetchGlobalModelCount();
      } else {
        globalModelCount.value = null;
      }
    },
  );
  const queryParam = ref({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const tableConfig = jsonConfig.tableConfig as TableRecord;

  const editFormConfig = ref();
  onMounted(() => {
    editFormConfig.value = resolveDependencies(dataConfig as any);
  });

  const tableData = ref<any[]>([]);
  const pageTotal = ref<number>(0);
  const tenantScopeVisible = ref(false);
  const tenantScopeList = ref<any[]>([]);

  const fetchData = async () => {
    setLoading(true);
    const pageData = await page(pageParam.value, queryParam.value);
    setLoading(false);
    tableData.value = pageData.records;
    pageTotal.value = Number.parseInt(pageData.total, 10);
  };
  fetchData();

  const addData = () => {
    editFormTitle.value = '新建数据模型';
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
    detailFormVisible.value = true;
    detailParam.value = row;
  };

  const uploadData = () => {
    // 每次打开导入弹窗都回到默认「更新覆盖」，全量覆盖必须当次显式选择
    importData.value.importMode = 'UPDATE_COVER';
    globalModelCount.value = null;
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

  const viewTenantScope = (row: any) => {
    tenantScopeList.value = Array.isArray(row?.tenantScopeList) ? row.tenantScopeList : [];
    tenantScopeVisible.value = true;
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
    editParam.value = {};
  };

  const handleEvent = useEventHandle({
    add: addData,
    edit: editData,
    delete: deleteData,
    success: search,
    search,
    close: closeModal,
    afterClose: closeModal,
    upload: uploadData,
    export: exportData,
    refreshCache: refreshCacheData,
    viewTenantScope,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    edit: editData,
    delete: deleteData,
    success: search,
    search: fetchData,
    close: closeModal,
    afterClose: closeModal,
    upload: uploadData,
    export: exportData,
    refreshCache: refreshCacheData,
    viewTenantScope,
  });
</script>

<style lang="less" scoped>
  .model-import-full-cover-confirm {
    margin-top: 10px;
    padding: 10px 12px;
    border: 1px solid rgb(var(--sp-danger-rgb-5, 217, 48, 51) / 40%);
    border-radius: 4px;
    background: var(--sp-color-fill-subtle);

    p {
      margin: 0;
      color: var(--sp-color-text-danger, #d93026);
      font-size: 12px;
      line-height: 20px;

      & + p {
        margin-top: 4px;
        color: var(--sp-color-text-tertiary);
      }
    }

    b {
      color: var(--sp-color-text-danger, #d93026);
      font-weight: 600;
    }
  }
</style>
