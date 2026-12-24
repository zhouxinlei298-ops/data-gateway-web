<template>
  <div>
    <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
    <SpTable
      v-model:page-param="pageParam"
      :scrollbar="true"
      :scroll="tableScroll"
      :data="tableData"
      pagination
      :total="pageTotal"
      :loading="loading"
      :config="tableConfig"
      @event="handleTableEvent"
    />
    <SpAModal
      v-model:open="clearCacheVisible"
      title="清理缓存"
      title-align="start"
      ok-text="清理"
      :confirm-loading="clearCacheLoading"
      destroy-on-hidden
      @ok="handleClearCacheBeforeOkAntdOk"
      @cancel="closeClearCacheModal"
    >
      <SpAForm ref="clearCacheFormRef" :model="clearCacheForm" layout="vertical">
        <SpAFormItem name="key" label="缓存key" required :rules="[{ required: true, message: '请输入缓存key' }]">
          <SpAInput v-model:value="clearCacheForm.key" allow-clear placeholder="请输入缓存key，支持模糊清理" />
          <template #help>系统会清理包含该 key 的缓存。</template>
        </SpAFormItem>
      </SpAForm>
    </SpAModal>
  </div>
</template>

<script setup lang="ts">
  import type { TableRecord } from '@sparkzxl/shared-types';
  import { reactive, ref } from 'vue';
  import { FormRecord } from '@/types';
  import { page, deleteById, clearByKey } from '@/api/cache';
  import { message } from 'antdv-next';
  import type { FormInstance } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/cache.json';
  import { PageParam } from '@/types/global';

  const tableScroll = {
    y: (window.innerHeight * (100 - 55)) / 100,
  };
  const { loading, setLoading } = useLoading(true);
  const editFormTitle = ref('新建缓存');
  const editFormVisible = ref(false);
  const editParam = ref({});
  const queryParam = ref({});
  const clearCacheVisible = ref(false);
  const clearCacheLoading = ref(false);
  const clearCacheFormRef = ref<FormInstance>();
  const clearCacheForm = reactive({
    key: '',
  });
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
    editFormTitle.value = '新建缓存';
    editFormVisible.value = true;
    editParam.value = {};
  };
  const deleteData = async (row: any) => {
    const data = await deleteById({ key: row.key });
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
  const openClearCacheModal = () => {
    clearCacheForm.key = '';
    clearCacheVisible.value = true;
  };
  const closeClearCacheModal = () => {
    clearCacheVisible.value = false;
    clearCacheForm.key = '';
    clearCacheFormRef.value?.clearValidate();
  };
  const handleClearCacheBeforeOkAntdOk = async () => {
    let closed = false;
    await handleClearCacheBeforeOk((value: boolean) => {
      closed = value !== false;
    });
    if (!closed) clearCacheVisible.value = true;
  };
  const handleClearCacheBeforeOk = async (done: (closed: boolean) => void) => {
    try {
      await clearCacheFormRef.value?.validate();
    } catch {
      done(false);
      return;
    }
    clearCacheLoading.value = true;
    clearCacheLoading.value = true;
    try {
      const clearCount = await clearByKey({ key: clearCacheForm.key.trim() });
      message.success(`本次共清理掉 ${clearCount} 条数据`);
      closeClearCacheModal();
      await fetchData();
      done(true);
    } catch {
      message.error({
        content: '清理失败',
        duration: 2,
      });
      done(false);
    } finally {
      clearCacheLoading.value = false;
    }
  };
  const editData = (row: any) => {
    editFormTitle.value = '修改缓存';
    editParam.value = { ...row };
    editFormVisible.value = true;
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
    clearCache: openClearCacheModal,
    search,
    close: closeModal,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    clearCache: openClearCacheModal,
    search: fetchData,
    close: closeModal,
  });
</script>
