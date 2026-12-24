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
    <MappingRuleEditModal v-model:open="editFormVisible" :title="editFormTitle" :data="editParam" @save="handleSaveRule" />
  </div>
</template>

<script setup lang="ts">
  import { message } from 'antdv-next';
  import { ref } from 'vue';
  import { deleteById, MappingRulePayload, MappingRuleQuery, MappingRuleVO, page, save, update } from '@/api/mapping-rule';
  import { listSkeletons } from '@/api/mapping-rule-template';
  import jsonConfig from '@/pageconfig/mapping-rule.json';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import { FormRecord, TableRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { applyRuleTypeOptionsToFormConfig, BUILTIN_RULE_CODES, getRuleTypeName, getStatusName, setRuleSkeletonConfigs } from './utils';
  import MappingRuleEditModal from './module/MappingRuleEditModal.vue';

  const { loading, setLoading } = useLoading(true);
  const queryParam = ref<MappingRuleQuery>({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const pageTotal = ref(0);
  const tableData = ref<Array<MappingRuleVO & { ruleTypeName: string; statusName: string }>>([]);
  const editFormVisible = ref(false);
  const editFormTitle = ref('新建映射规则');
  const editParam = ref<Partial<MappingRulePayload>>({});

  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };
  const tableScroll = {
    y: (window.innerHeight * (100 - 58)) / 100,
  };

  function normalizeRecord(record: MappingRuleVO) {
    return {
      ...record,
      ruleTypeName: getRuleTypeName(record.ruleType),
      statusName: getStatusName(record.status),
    };
  }

  function normalizeQueryParam() {
    const { status, ...rest } = queryParam.value;
    const normalizedParam: MappingRuleQuery = { ...rest };
    const rawStatus = status as unknown;

    if (rawStatus === '1') {
      normalizedParam.status = true;
    } else if (rawStatus === '0') {
      normalizedParam.status = false;
    } else if (typeof rawStatus === 'boolean') {
      normalizedParam.status = rawStatus;
    }

    return normalizedParam;
  }

  async function fetchData() {
    setLoading(true);
    const pageData = await page(pageParam.value, normalizeQueryParam());
    setLoading(false);
    tableData.value = (pageData.records || []).map(normalizeRecord);
    pageTotal.value = Number.parseInt(`${pageData.total || 0}`, 10);
  }

  function addData() {
    editFormTitle.value = '新建映射规则';
    editParam.value = {
      status: true,
    };
    editFormVisible.value = true;
  }

  function editData(row: MappingRuleVO) {
    editFormTitle.value = '修改映射规则';
    editParam.value = { ...row };
    editFormVisible.value = true;
  }

  async function deleteData(row: MappingRuleVO) {
    if (BUILTIN_RULE_CODES.includes(row.ruleCode)) {
      message.warning('内置规则不建议删除，请改为禁用');
      return;
    }

    const data = await deleteById({ id: row.id });
    if (data) {
      message.success('删除成功');
      await fetchData();
    } else {
      message.error('删除失败');
    }
  }

  async function handleSaveRule(payload: MappingRulePayload) {
    const data = payload.id ? await update(payload) : await save(payload);
    if (data) {
      message.success('保存成功');
      editFormVisible.value = false;
      editParam.value = {};
      await fetchData();
    } else {
      message.error('保存失败');
    }
  }

  function search() {
    pageParam.value.current = 1;
    fetchData();
  }

  const handleEvent = useEventHandle({
    add: addData,
    edit: editData,
    delete: deleteData,
    search,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    edit: editData,
    delete: deleteData,
    search: fetchData,
  });

  async function initializeRuleTypeOptions() {
    try {
      const skeletons = await listSkeletons();
      setRuleSkeletonConfigs(skeletons);
      applyRuleTypeOptionsToFormConfig(queryFormConfig);
    } catch {
      setRuleSkeletonConfigs([]);
      applyRuleTypeOptionsToFormConfig(queryFormConfig);
      message.error('规则骨架加载失败，规则类型查询条件暂不可用');
    }
  }

  initializeRuleTypeOptions();
  fetchData();
</script>

<style scoped lang="less"></style>
