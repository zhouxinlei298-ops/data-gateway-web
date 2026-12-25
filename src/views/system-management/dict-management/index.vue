<template>
  <div class="dict-management">
    <SpACard class="dict-panel" :styles="{ header: headerStyle, body: bodyStyle }">
      <template #title>
        <div class="dict-panel__title">
          <SpIcon name="DatabaseOutlined" :size="18" />
          <span>数据词典</span>
        </div>
      </template>
      <template #extra>
        <SpASpace>
          <SpATypographyText type="secondary">字典类型与字典项为「一对多」；可按数据编码、数据名称、类型与状态筛选</SpATypographyText>
          <SpAButton @click="categoryManagerVisible = true">
            <template #icon><SpIcon name="AppstoreOutlined" /></template>
            类型管理
          </SpAButton>
        </SpASpace>
      </template>

      <SpQueryForm :key="formKey" v-model="queryParam" :config="queryFormConfig" reset-trigger-search @event="handleQueryEvent" />

      <div class="dict-table-wrap">
        <SpTable
          v-model:page-param="pageParam"
          :scrollbar="true"
          auto-height="container"
          :data="tableData"
          :loading="Boolean(loading)"
          pagination
          :total="pageTotal"
          :config="tableConfig"
          @event="handleTableEvent"
        >
          <template #dataType="{ record }">
            <span
              class="type-cell"
              :title="[typeName(record), record.dataType].filter(Boolean).join(' · ') + '（点击按此类型筛选）'"
              @click="filterByType(record.dataType)"
            >
              <span class="type-cell__name">{{ typeName(record) }}</span>
              <span class="type-cell__code">{{ record.dataType }}</span>
            </span>
          </template>
        </SpTable>
      </div>

      <SpEditModal
        v-model:open="editFormVisible"
        :title="editFormTitle"
        :data="editParam"
        :config="editFormConfig"
        @event="handleTableEvent"
      />
    </SpACard>

    <BatchDictEditModal
      v-model:open="batchEditVisible"
      :title="batchEditTitle"
      :category="currentCategory"
      @success="refreshAfterMutation"
    />
    <CategoryManagerDrawer v-model:open="categoryManagerVisible" @changed="onCategoryChanged" />
  </div>
</template>

<script lang="ts" setup>
  import { computed, ref } from 'vue';
  import { message as Message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import type { FormRecord, TableRecord } from '@/types';
  import type { PageParam } from '@/types/global';
  import jsonConfig from '@/pageconfig/dict.json';
    import { deleteDict, dictCategoryList, pageDict, refreshCache } from '@/api/dict';
  import dictEditConfig from './module/data-config.json';
  import BatchDictEditModal from './module/BatchDictEditModal.vue';
  import CategoryManagerDrawer from './module/CategoryManagerDrawer.vue';

  const { loading, setLoading } = useLoading(true);
  const tableData = ref<any[]>([]);
  const pageTotal = ref(0);
  const pageParam = ref<PageParam>({ current: 1, size: 20 });
  const queryParam = ref<Record<string, any>>({});
  /** SpQueryForm 不做外部到内部反向同步，程序化改条件时通过 key 重建。 */
  const formKey = ref(0);
  const categories = ref<any[]>([]);
  const categoryManagerVisible = ref(false);

  const headerStyle = ref({ height: '56px', border: 0, flex: '0 0 auto' });
  const bodyStyle = computed(() => ({
    flex: '1 1 0',
    minHeight: '0',
    padding: '0 20px 20px 20px',
    overflow: 'hidden' as const,
    display: 'flex',
    flexDirection: 'column' as const,
  }));

  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };
  const ALL_TYPES = '__all__';

  const categoryOptions = computed(() => [
    { key: ALL_TYPES, label: '全部类型', value: ALL_TYPES },
    ...categories.value.map((item: any) => ({ key: item.code, label: `${item.name}（${item.code}）`, value: item.code })),
  ]);

  const queryFormConfig = computed<FormRecord>(() => {
    const base = jsonConfig.queryForm as unknown as FormRecord;
    return {
      ...base,
      fieldList: base.fieldList.map((field: any) =>
        field.fieldCode === 'dataType' ? { ...field, datasource: { type: 'local', multiple: false, data: categoryOptions.value } } : field,
      ),
    };
  });

  const categoryNameMap = computed(() => {
    const map: Record<string, string> = {};
    categories.value.forEach((item: any) => {
      map[item.code] = item.name;
    });
    return map;
  });
  const typeName = (record: any) => categoryNameMap.value[record.dataType] || record.dataTypeName || record.dataType || '-';

  const currentCategory = computed(() => {
    const { dataType } = queryParam.value;
    return categories.value.find((item: any) => item.code === dataType) || {};
  });
  const batchEditVisible = ref(false);
  const batchEditTitle = computed(() => `批量新建字典项【${currentCategory.value.name || '未选择类型'}】`);

  const editFormVisible = ref(false);
  const editFormTitle = ref('新建字典项');
  const editParam = ref<Record<string, unknown>>({});
  const editFormConfig = dictEditConfig as unknown as FormRecord;

  const buildQuery = () => {
    const { dataCode, dataName, dataType, status } = queryParam.value;
    const normalizedStatus = status === undefined || status === null || status === '' ? undefined : status === 'true' || status === true;
    return {
      dataCode: dataCode || undefined,
      dataName: dataName || undefined,
      dataType: dataType === ALL_TYPES ? undefined : dataType || undefined,
      status: normalizedStatus,
    };
  };

  const applyDefaultType = () => {
    if (!queryParam.value.dataType && categories.value.length) {
      queryParam.value = { ...queryParam.value, dataType: categories.value[0].code };
      formKey.value += 1;
    }
  };

  const getDictList = async () => {
    setLoading(true);
    try {
      const res = await pageDict(pageParam.value, buildQuery());
      tableData.value = res.records || [];
      pageTotal.value = Number.parseInt(String(res.total ?? 0), 10) || 0;
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    categories.value = (await dictCategoryList({})) || [];
  };

  const onCategoryChanged = async () => {
    await loadCategories();
    if (queryParam.value.dataType !== ALL_TYPES && !categories.value.some((item: any) => item.code === queryParam.value.dataType)) {
      queryParam.value = { ...queryParam.value, dataType: '' };
      formKey.value += 1;
    }
    applyDefaultType();
    await getDictList();
  };

  const filterByType = (dataType: string) => {
    if (!dataType) return;
    queryParam.value = { ...queryParam.value, dataType };
    formKey.value += 1;
    pageParam.value.current = 1;
    getDictList();
  };

  const refreshAfterMutation = async () => {
    await getDictList();
    const maxPage = Math.max(1, Math.ceil(pageTotal.value / (pageParam.value.size || 20)));
    if (pageParam.value.current > maxPage) {
      pageParam.value.current = maxPage;
      await getDictList();
    }
  };

  const handleQueryEvent = useEventHandle({
    search: () => {
      pageParam.value.current = 1;
      applyDefaultType();
      return getDictList();
    },
  });

  const addData = () => {
    if (!currentCategory.value?.code) {
      Message.warning('请先在筛选里选择具体类型，再新增字典项');
      return;
    }
    batchEditVisible.value = true;
  };

  const deleteData = async (row: any) => {
    const data = await deleteDict({ id: row.id });
    if (data) {
      Message.success('删除成功');
      await refreshAfterMutation();
    } else {
      Message.error('删除失败');
    }
  };

  const editData = (row: any) => {
    editFormTitle.value = `修改字典项【${typeName(row)}】`;
    editParam.value = { ...row };
    editFormVisible.value = true;
  };

  const handleRefreshCache = async () => {
    const loadingMsg = Message.loading({ content: '正在刷新缓存，请稍候...', duration: 0 });
    try {
      await refreshCache();
      Message.success('缓存刷新成功');
      await refreshAfterMutation();
    } catch {
      Message.error('缓存刷新失败');
    } finally {
      loadingMsg();
    }
  };

  const handleTableEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    success: refreshAfterMutation,
    search: getDictList,
    refreshCache: handleRefreshCache,
    afterClose: () => {
      editFormVisible.value = false;
      editParam.value = {};
    },
  });

  const bootstrap = async () => {
    await loadCategories();
    applyDefaultType();
    await getDictList();
  };
  bootstrap();
</script>

<style lang="less" scoped>
  .dict-management {
    position: absolute;
    inset: 0;
    min-height: 420px;
  }

  .dict-panel {
    height: 100%;
    display: flex;
    flex-direction: column;
    border-radius: 4px;
    overflow: hidden;
    background: var(--sp-color-surface-container);
  }

  .dict-panel__title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 500;
  }

  .dict-table-wrap {
    flex: 1 1 0;
    min-height: 0;
  }

  .type-cell {
    display: flex;
    flex-direction: column;
    min-width: 0;
    line-height: 1.35;
    cursor: pointer;
  }

  .type-cell__name {
    overflow: hidden;
    color: var(--sp-color-text-primary);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .type-cell__code {
    overflow: hidden;
    color: var(--sp-color-text-secondary);
    font-size: 12px;
    text-overflow: ellipsis;
    white-space: nowrap;

    &:hover {
      color: var(--sp-color-text-brand);
    }
  }
</style>
