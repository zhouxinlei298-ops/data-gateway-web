<template>
  <SpADrawer :open="open" :size="900" title="值映射规则管理" placement="right" @close="handleClose">
    <template #extra>
      <SpAButton color="primary" variant="solid" @click="createRule">
        <template #icon><SpIcon name="PlusOutlined" /></template>
        新建规则
      </SpAButton>
    </template>

    <SpAInputSearch v-model:value="keyword" class="rule-search" placeholder="搜索映射名称 / 编码" allow-clear />

    <SpATable
      :data-source="filteredRules"
      :loading="loading"
      :pagination="false"
      :scroll="{ y: 420 }"
      row-key="id"
      size="small"
      :columns="columns"
    >
      <template #emptyText>
        <SpAEmpty :description="keyword ? '没有匹配的值映射规则' : '暂无值映射规则'" />
      </template>
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'mappingCode'">
          <SpCopyText :text="record.mappingCode" />
        </template>
        <template v-if="column.key === 'status'">
          <SpATag :color="record.status ? 'success' : 'default'">{{ record.status ? '启用' : '停用' }}</SpATag>
        </template>
        <template v-if="column.key === 'operation'">
          <SpASpace :size="4">
            <SpAButton color="primary" variant="text" size="small" @click="editRule(record)">编辑</SpAButton>
            <SpADivider vertical />
            <SpAPopconfirm
              title="删除后该规则下的映射项将不可用，确定删除？"
              ok-text="删除"
              :ok-button-props="{ color: 'danger', variant: 'solid' }"
              @confirm="removeRule(record)"
            >
              <SpAButton color="danger" variant="text" size="small">删除</SpAButton>
            </SpAPopconfirm>
          </SpASpace>
        </template>
      </template>
    </SpATable>

    <SpEditModal v-model:open="editVisible" :title="editTitle" :data="editParam" :config="editConfig" @event="handleEditEvent" />
  </SpADrawer>
</template>

<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';
  import { message as Message } from 'antdv-next';
  import { useEventHandle } from '@sparkzxl/ui-components';
  import type { FormRecord } from '@/types';
  import { list, deleteById } from '@/api/value-mapping';
  import ruleEditConfig from './data-config-category.json';

  const props = defineProps<{ open: boolean }>();
  const emit = defineEmits<{ (e: 'changed'): void; (e: 'update:open', value: boolean): void }>();

  const loading = ref(false);
  const rules = ref<any[]>([]);
  const keyword = ref('');
  const editVisible = ref(false);
  const editTitle = ref('新建值映射规则');
  const editParam = ref<Record<string, unknown>>({});
  const editConfig = ruleEditConfig as unknown as FormRecord;

  const columns = [
    { title: '映射编码', dataIndex: 'mappingCode', key: 'mappingCode', width: 190 },
    { title: '映射名称', dataIndex: 'mappingName', key: 'mappingName', width: 180 },
    { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
    { title: '状态', dataIndex: 'status', key: 'status', width: 80 },
    { title: '操作', key: 'operation', width: 150, align: 'center' },
  ] as any[];

  const filteredRules = computed(() => {
    const keywordValue = keyword.value.trim().toLowerCase();
    if (!keywordValue) return rules.value;
    return rules.value.filter((item: any) => `${item.mappingName || ''} ${item.mappingCode || ''}`.toLowerCase().includes(keywordValue));
  });

  const load = async () => {
    loading.value = true;
    try {
      rules.value = (await list({})) || [];
    } finally {
      loading.value = false;
    }
  };

  const createRule = () => {
    editTitle.value = '新建值映射规则';
    editParam.value = {};
    editVisible.value = true;
  };

  const editRule = (record: any) => {
    editTitle.value = `修改值映射规则【${record.mappingName}】`;
    editParam.value = { ...record };
    editVisible.value = true;
  };

  const reload = async () => {
    await load();
    emit('changed');
  };

  const removeRule = async (record: any) => {
    const data = await deleteById({ id: record.id });
    if (data) {
      Message.success('删除成功');
      await reload();
    } else {
      Message.error('删除失败');
    }
  };

  const handleEditEvent = useEventHandle({
    success: reload,
    afterClose: () => {
      editVisible.value = false;
      editParam.value = {};
    },
  });

  const handleClose = () => {
    emit('update:open', false);
    emit('changed');
  };

  watch(
    () => props.open,
    (open) => {
      if (open) load();
    },
    { immediate: true },
  );
</script>

<style lang="less" scoped>
  .rule-search {
    margin-bottom: 12px;
  }
</style>
