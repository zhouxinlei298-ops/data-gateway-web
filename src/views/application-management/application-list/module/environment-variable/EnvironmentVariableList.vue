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
  import jsonConfig from '@/pageconfig/environment-variable.json';
  import editConfig from './data-config.json';
  import { FormRecord } from '@/types';
  import { deleteById, page } from '@/api/environment-variable';
  import { message } from 'antdv-next';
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
      type: String,
      required: false,
      default: () => {
        return '';
      },
    },
  });

  const tableScroll = {
    y: (window.innerHeight * (100 - 65)) / 100,
  };

  const { loading, setLoading } = useLoading(true);
  const appId = ref<string>();
  const queryParam = ref({
    appId: appId.value,
  });
  const editFormTitle = ref('新建环境变量');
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
    queryParam.value.appId = appId.value;
    const pageData = await page(pageParam.value, queryParam.value);
    setLoading(false);
    tableData.value = pageData.records;
    pageTotal.value = Number.parseInt(pageData.total, 10);
  };
  const loadData = (data: string) => {
    appId.value = data;
  };
  const addData = () => {
    editFormTitle.value = '新建环境变量';
    editParam.value = {
      appId: appId.value,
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
    editFormTitle.value = '修改环境变量';
    editParam.value = {
      id: row.id,
      apiId: appId.value,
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
