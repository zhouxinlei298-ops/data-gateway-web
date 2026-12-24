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
    >
      <template #status="{ record }">
        <SpAPopconfirm :title="record.status ? '确认禁用该规则模板？' : '确认启用该规则模板？'" @confirm="toggleStatus(record)">
          <SpASwitch :checked="record.status" checked-children="启用" un-checked-children="禁用" />
        </SpAPopconfirm>
      </template>
    </SpTable>
    <MappingRuleTemplateDetailModal v-model:open="detailVisible" :data="detailData" />
    <MappingRuleTemplateEditModal v-model:open="editFormVisible" :title="editFormTitle" :data="editParam" @save="handleSaveTemplate" />
  </div>
</template>

<script setup lang="ts">
  import { message } from 'antdv-next';
  import { ref } from 'vue';
  import {
    listSkeletons,
    MappingRuleTemplateQuery,
    MappingRuleTemplateVO,
    page,
    save,
    update,
    updateStatus,
  } from '@/api/mapping-rule-template';
  import jsonConfig from '@/pageconfig/mapping-rule-template.json';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import { FormRecord, TableRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import {
    applyRuleTypeOptionsToFormConfig,
    getRuleTypeName,
    getStatusName,
    setRuleSkeletonConfigs,
  } from '../mapping-rule-management/utils';
  import MappingRuleTemplateDetailModal from './module/MappingRuleTemplateDetailModal.vue';
  import MappingRuleTemplateEditModal from './module/MappingRuleTemplateEditModal.vue';

  const { loading, setLoading } = useLoading(true);
  const queryParam = ref<MappingRuleTemplateQuery>({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const pageTotal = ref(0);
  const tableData = ref<Array<MappingRuleTemplateVO & { ruleTypeName: string; statusName: string }>>([]);
  const detailVisible = ref(false);
  const detailData = ref<MappingRuleTemplateVO>();
  const editFormVisible = ref(false);
  const editFormTitle = ref('新建映射规则模板');
  const editParam = ref<Partial<MappingRuleTemplateVO>>({});

  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };
  const tableScroll = {
    y: (window.innerHeight * (100 - 58)) / 100,
  };

  function normalizeRecord(record: MappingRuleTemplateVO) {
    return {
      ...record,
      ruleTypeName: getRuleTypeName(record.ruleType),
      statusName: getStatusName(record.status),
    };
  }

  function normalizeQueryParam() {
    const { status, ...rest } = queryParam.value;
    const normalizedParam: MappingRuleTemplateQuery = { ...rest };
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

  function search() {
    pageParam.value.current = 1;
    fetchData();
  }

  function addData() {
    editFormTitle.value = '新建映射规则模板';
    editParam.value = {
      sort: 0,
      status: true,
    };
    editFormVisible.value = true;
  }

  function editData(row: MappingRuleTemplateVO) {
    editFormTitle.value = '编辑映射规则模板';
    editParam.value = { ...row };
    editFormVisible.value = true;
  }

  function detail(row: MappingRuleTemplateVO) {
    // 浅拷贝防引用复用（AGENTS.md EditModal/Detail 防坑约定）
    detailData.value = { ...row };
    detailVisible.value = true;
  }

  async function toggleStatus(row: MappingRuleTemplateVO) {
    if (!row.id) {
      message.warning('模板ID不能为空');
      return;
    }
    const nextStatus = !row.status;
    const data = await updateStatus({ id: row.id, status: nextStatus });
    if (data) {
      message.success(nextStatus ? '启用成功' : '禁用成功');
      await fetchData();
    } else {
      message.error(nextStatus ? '启用失败' : '禁用失败');
    }
  }

  async function handleSaveTemplate(payload: MappingRuleTemplateVO) {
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

  const handleEvent = useEventHandle({
    add: addData,
    edit: editData,
    detail,
    toggleStatus,
    search,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    edit: editData,
    detail,
    toggleStatus,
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
