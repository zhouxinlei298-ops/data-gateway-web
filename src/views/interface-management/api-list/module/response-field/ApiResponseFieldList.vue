<template>
  <ApiContractFieldWorkbench
    :field-rows="fieldSourceRows"
    :current-count="tableData.length"
    field-title="资源出参字段明细"
    field-hint="字段编码、类型、必填与路径同时可见"
  >
    <template #filters>
      <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
    </template>
    <template #table>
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
    </template>
  </ApiContractFieldWorkbench>
  <FieldEditModal v-model:open="editFormVisible" field-type="response" :data="editParam" :title="editFormTitle" @event="handleEvent" />
</template>

<script lang="ts" setup>
  import type { TableRecord } from '@sparkzxl/shared-types';
  import { PageParam } from '@/types/global';
  import jsonConfig from '@/pageconfig/api-response-field.json';
  import { FormRecord } from '@/types';
  import { deleteById, page } from '@/api/api-response-field';
  import { message } from 'antdv-next';
  import { computed } from 'vue';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import generateApiInitFormModel from '@/types/ApiFormModel';
  import ApiContractFieldWorkbench from '../ApiContractFieldWorkbench.vue';
  import FieldEditModal from '../FieldEditModal.vue';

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

  const tableScroll = { y: 240 };

  const { loading, setLoading } = useLoading(true);
  const apiData = ref<any>(generateApiInitFormModel());
  const queryParam = ref({
    apiId: apiData.value.id,
  });
  const editFormTitle = ref('新建资源出参字段');
  const editFormVisible = ref(false);
  const editParam = ref({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const tableConfig = jsonConfig.tableConfig as TableRecord;
  const tableData = ref<any[]>([]);
  const allFieldRows = ref<any[]>([]);
  const pageTotal = ref<number>(0);
  const fieldSourceRows = computed(() => (allFieldRows.value.length ? allFieldRows.value : tableData.value));
  const fetchData = async () => {
    if (!apiData.value.id) {
      tableData.value = [];
      allFieldRows.value = [];
      pageTotal.value = 0;
      setLoading(false);
      return;
    }
    setLoading(true);
    queryParam.value.apiId = apiData.value.id;
    try {
      const [pageData, summary] = await Promise.all([
        page(pageParam.value, queryParam.value),
        page({ current: 1, size: pageParam.value.size }, queryParam.value).catch(() => null),
      ]);
      tableData.value = pageData.records || [];
      pageTotal.value = Number.parseInt(pageData.total, 10) || 0;
      allFieldRows.value = summary?.records?.length ? summary.records : tableData.value;
    } finally {
      setLoading(false);
    }
  };
  const loadData = (data: any) => {
    apiData.value = data;
  };
  const addData = () => {
    editFormTitle.value = '新建资源出参字段';
    editParam.value = {
      apiId: apiData.value.id,
      apiName: apiData.value.apiName,
      modelCode: apiData.value.modelCode,
      modelType: apiData.value.appType,
      modelDataId: null,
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
    editFormTitle.value = '修改资源出参字段';
    editParam.value = {
      id: row.id,
      apiId: apiData.value.id,
      apiName: apiData.value.apiName,
      modelCode: apiData.value.modelCode,
      modelType: apiData.value.appType,
      modelDataId: null,
    };
    editFormVisible.value = true;
  };
  const search = () => {
    fetchData();
  };
  const closeModal = (data: any) => {
    editFormVisible.value = data;
    editParam.value = {};
    fetchData();
  };
  const handleEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    search,
    close: closeModal,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    search: fetchData,
    close: closeModal,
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
    allFieldRows.value = [];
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
