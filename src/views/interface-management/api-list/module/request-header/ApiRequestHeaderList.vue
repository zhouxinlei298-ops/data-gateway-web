<template>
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
</template>

<script lang="ts" setup>
  import type { TableRecord } from '@sparkzxl/shared-types';
  import { PageParam } from '@/types/global';
  import jsonConfig from '@/pageconfig/api-request-header.json';
  import editConfig from './data-config.json';
  import { FormRecord } from '@/types';
  import { deleteById, page } from '@/api/api-request-header';
  import { message } from 'antdv-next';
  import { computed } from 'vue';
  import { useWindowSize } from '@vueuse/core';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';

  const generateFormModel = () => {
    return {
      id: null,
      apiId: null,
      headerKey: null,
      headerName: null,
      headerValue: null,
      valueType: `${1}`,
      generatorExpr: null,
      required: true,
      description: null,
      version: '1.0',
      status: true,
    };
  };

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

  // 表格高度跟随窗口尺寸自适应
  const { height: windowHeight } = useWindowSize();
  const tableScroll = computed(() => ({
    y: (windowHeight.value * (100 - 60)) / 100,
  }));

  const { loading, setLoading } = useLoading(true);
  const apiData = ref<any>(generateFormModel());
  const queryParam = ref({
    apiId: apiData.value.id,
  });
  const editFormTitle = ref('新建请求Header');
  const editFormVisible = ref(false);
  const editParam = ref<any>(generateFormModel());
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const editFormConfig = editConfig as unknown as FormRecord;
  const tableConfig = jsonConfig.tableConfig as TableRecord;
  const tableData = ref<any[]>([]);
  const pageTotal = ref<number>(0);
  const fetchData = async () => {
    setLoading(true);
    queryParam.value.apiId = apiData.value.id;
    const pageData = await page(pageParam.value, queryParam.value);
    setLoading(false);
    tableData.value = pageData.records;
    pageTotal.value = Number.parseInt(pageData.total, 10);
  };
  const loadData = (data: any) => {
    apiData.value = data;
  };
  const addData = () => {
    editFormTitle.value = '新建请求Header';
    editParam.value = {
      apiId: apiData.value.id,
      apiName: apiData.value.apiName,
      valueType: `${1}`,
      version: '1.0',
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
    editFormTitle.value = '修改请求Header';
    editParam.value = {
      id: row.id,
      apiId: apiData.value.id,
      apiName: apiData.value.apiName,
    };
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
    success: search,
    search,
    afterClose: closeModal,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    success: search,
    search: fetchData,
    afterClose: closeModal,
  });
  watch(
    () => props.data,
    (newVal) => {
      if (newVal) {
        loadData(newVal);
      }
    },
    {
      immediate: true,
    },
  );
  const resetForm = () => {
    queryParam.value = { apiId: '' };
    tableData.value = [];
    pageTotal.value = 0;
    editParam.value = {};
    editFormVisible.value = false;
    pageParam.value = { current: 1, size: 10 };
  };

  defineExpose({
    resetForm,
  });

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
