<template>
  <SpAModal
    :open="open"
    width="min(760px, calc(100vw - 32px))"
    title-align="start"
    :mask="{ closable: false }"
    :confirm-loading="saving"
    :ok-text="`保存全部（${rows.length}）`"
    :title="title"
    @cancel="handleCancel"
    @ok="handleSave"
  >
    <SpADescriptions :column="3" size="small" :items="categoryDescriptions" layout="vertical" class="batch-item-category" />
    <div class="batch-item-toolbar">
      <SpAButton color="primary" variant="solid" size="small" @click="openAddDialog">
        <template #icon>
          <SpIcon name="PlusOutlined" />
        </template>
        添加映射项
      </SpAButton>
    </div>
    <SpATable :columns="batchItemColumns" :data-source="rows" :pagination="false" :scroll="{ y: 360 }" row-key="rowKey">
      <template #emptyText>
        <SpAEmpty description="暂无映射项，点击上方按钮添加" />
      </template>
      <template #bodyCell="{ column, index }">
        <template v-if="column.dataIndex === 'sequence'">{{ index + 1 }}</template>
        <template v-else-if="column.dataIndex === 'operation'">
          <SpAButton color="primary" variant="text" size="small" @click="openEditDialog(index)">编辑</SpAButton>
          <SpADivider vertical style="margin: 0 6px" />
          <SpAButton color="danger" variant="text" size="small" @click="removeRow(index)">删除</SpAButton>
        </template>
      </template>
    </SpATable>

    <BatchItemFormModal
      v-model:open="itemDialogVisible"
      :title="itemDialogTitle"
      :value-mapping-id="category.id"
      :initial-value="editingItem"
      @confirm="confirmItemDialog"
    />
  </SpAModal>
</template>

<script lang="ts" setup>
  import { ref, watch, computed } from 'vue';
  import { message } from 'antdv-next';
  import type { DescriptionsProps } from 'antdv-next';
  import { batchSave, ValueMappingItemSaveItem } from '@/api/value-mapping-item';
  import BatchItemFormModal from './BatchItemFormModal.vue';

  const props = defineProps<{
    open: boolean;
    title: string;
    category: Record<string, any>;
  }>();

  const emit = defineEmits<{
    (e: 'update:open', val: boolean): void;
    (e: 'success'): void;
  }>();

  const batchItemColumns = [
    { title: '序号', dataIndex: 'sequence', key: 'sequence', width: 60, align: 'center' as const },
    { title: '源值', dataIndex: 'sourceValue', width: 180, ellipsis: true },
    { title: '目标值', dataIndex: 'targetValue', width: 180, ellipsis: true },
    { title: '排序', dataIndex: 'sort', width: 80, align: 'center' as const },
    { title: '操作', dataIndex: 'operation', key: 'operation', width: 120, align: 'center' as const, fixed: 'right' as const },
  ];

  const categoryDescriptions = computed<DescriptionsProps['items']>(() => {
    const c = props.category || {};
    return [
      { label: '规则名称', content: c.mappingName || '-' },
      { label: '规则编码', content: c.mappingCode || '-' },
      { label: '规则ID', content: String(c.id ?? '-') },
    ];
  });

  type BatchRow = ValueMappingItemSaveItem & { rowKey: string };
  const rows = ref<BatchRow[]>([]);
  const saving = ref(false);
  let rowSeq = 0;

  const resetRows = () => {
    rowSeq = 0;
    rows.value = [];
  };

  watch(
    () => props.open,
    (val) => {
      if (val) resetRows();
    },
  );

  const removeRow = (index: number) => rows.value.splice(index, 1);

  const itemDialogVisible = ref(false);
  const itemDialogTitle = ref('添加映射项');
  const editingIndex = ref<number>(-1);
  const editingItem = ref<ValueMappingItemSaveItem>();

  const openAddDialog = () => {
    editingIndex.value = -1;
    itemDialogTitle.value = '添加映射项';
    editingItem.value = undefined;
    itemDialogVisible.value = true;
  };

  const openEditDialog = (index: number) => {
    editingIndex.value = index;
    itemDialogTitle.value = '编辑映射项';
    editingItem.value = { ...rows.value[index] };
    itemDialogVisible.value = true;
  };

  const confirmItemDialog = async (value: ValueMappingItemSaveItem) => {
    const row =
      editingIndex.value >= 0 ? { ...value, rowKey: rows.value[editingIndex.value].rowKey } : { ...value, rowKey: `row-${(rowSeq += 1)}` };

    if (editingIndex.value >= 0) {
      rows.value[editingIndex.value] = row;
    } else {
      rows.value.push(row);
    }
    message.success(editingIndex.value >= 0 ? '已更新' : '已添加，可继续添加或保存全部');
    itemDialogVisible.value = false;
  };

  const validate = (): string | null => {
    if (!rows.value.length) return '请至少添加一条映射项';
    return null;
  };

  const handleSave = async () => {
    const error = validate();
    if (error) {
      message.warning(error);
      return;
    }
    saving.value = true;
    try {
      const ok = await batchSave({
        valueMappingId: props.category.id,
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        itemList: rows.value.map(({ rowKey: _k, ...rest }) => rest),
      });
      if (ok) {
        message.success(`批量保存成功，共 ${rows.value.length} 项`);
        emit('update:open', false);
        emit('success');
      }
    } finally {
      saving.value = false;
    }
  };

  const handleCancel = () => emit('update:open', false);
</script>

<style lang="less" scoped>
  .batch-item-category {
    margin-bottom: 12px;
    padding: 12px 16px;
    background: var(--sp-color-fill-subtle);
    border-radius: var(--sp-border-radius-block);
  }
  .batch-item-toolbar {
    display: flex;
    align-items: center;
    margin-bottom: 12px;
  }
  .batch-item-table {
  }
</style>
