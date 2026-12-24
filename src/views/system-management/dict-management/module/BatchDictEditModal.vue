<template>
  <SpAModal
    :open="open"
    width="min(880px, calc(100vw - 32px))"
    title-align="start"
    :mask="{ closable: false }"
    :confirm-loading="saving"
    :ok-text="`保存全部（${rows.length}）`"
    :title="title"
    @cancel="handleCancel"
    @ok="handleSave"
  >
    <SpADescriptions :column="4" size="small" :items="categoryDescriptions" layout="vertical" class="batch-dict-category" />
    <div class="batch-dict-toolbar">
      <SpAButton color="primary" variant="solid" size="small" @click="openAddDialog">
        <template #icon>
          <SpIcon name="PlusOutlined" />
        </template>
        添加字典项
      </SpAButton>
    </div>
    <SpATable :columns="batchDictColumns" :data-source="rows" :pagination="false" :scroll="{ y: 360 }" row-key="rowKey">
      <template #emptyText>
        <SpAEmpty description="暂无字典项，点击上方按钮添加" />
      </template>
      <template #bodyCell="{ column, record, index }">
        <template v-if="column.dataIndex === 'sequence'">{{ index + 1 }}</template>
        <template v-else-if="column.dataIndex === 'status'">
          <SpATag :color="record.status ? 'success' : 'default'">{{ record.status ? '启用' : '禁用' }}</SpATag>
        </template>
        <template v-else-if="column.dataIndex === 'operation'">
          <SpAButton color="primary" variant="text" size="small" @click="openEditDialog(index)">编辑</SpAButton>
          <SpADivider vertical style="margin: 0 6px" />
          <SpAButton color="danger" variant="text" size="small" @click="removeRow(index)">删除</SpAButton>
        </template>
      </template>
    </SpATable>

    <BatchDictItemModal
      v-model:open="itemDialogVisible"
      :title="itemDialogTitle"
      :data-type="category.code || ''"
      :initial-value="editingItem"
      @confirm="confirmItemDialog"
    />
  </SpAModal>
</template>

<script lang="ts" setup>
  import { ref, watch, computed } from 'vue';
  import { message } from 'antdv-next';
  import type { DescriptionsProps } from 'antdv-next';
  import { batchSaveDict, DictSaveItem } from '@/api/dict';
  import BatchDictItemModal from './BatchDictItemModal.vue';

  const props = defineProps<{
    open: boolean;
    title: string;
    category: Record<string, any>;
  }>();

  const emit = defineEmits<{
    (e: 'update:open', val: boolean): void;
    (e: 'success'): void;
  }>();

  const batchDictColumns = [
    { title: '序号', dataIndex: 'sequence', key: 'sequence', width: 60, align: 'center' as const },
    { title: '数据编码', dataIndex: 'dataCode', width: 130, ellipsis: true },
    { title: '数据名称', dataIndex: 'dataName', width: 130, ellipsis: true },
    { title: '数据值', dataIndex: 'dataValue', width: 120, ellipsis: true },
    { title: '数据标签', dataIndex: 'dataTags', width: 120, ellipsis: true },
    { title: '排序', dataIndex: 'sort', width: 70, align: 'center' as const },
    { title: '状态', dataIndex: 'status', key: 'status', width: 80, align: 'center' as const },
    { title: '操作', dataIndex: 'operation', key: 'operation', width: 120, align: 'center' as const, fixed: 'right' as const },
  ];

  // 类型基础信息
  const typeTextMap: Record<string, string> = { system: '系统', business: '业务' };
  const formatStatus = (s: any): string => {
    if (s === undefined) return '-';
    return s ? '启用' : '禁用';
  };
  const categoryDescriptions = computed<DescriptionsProps['items']>(() => {
    const c = props.category || {};
    return [
      { label: '类型名称', content: c.name || '-' },
      { label: '类型编码', content: c.code || '-' },
      { label: '配置类型', content: typeTextMap[c.type] || '-' },
      { label: '状态', content: formatStatus(c.status) },
    ];
  });

  // 表格行数据
  type BatchRow = DictSaveItem & { rowKey: string };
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

  // 行录入弹框（新增 / 编辑共用）
  const itemDialogVisible = ref(false);
  const itemDialogTitle = ref('添加字典项');
  const editingIndex = ref<number>(-1);
  const editingItem = ref<DictSaveItem>();

  const openAddDialog = () => {
    editingIndex.value = -1;
    itemDialogTitle.value = '添加字典项';
    itemDialogVisible.value = true;
  };

  const openEditDialog = (index: number) => {
    editingIndex.value = index;
    itemDialogTitle.value = '编辑字典项';
    editingItem.value = { ...rows.value[index] };
    itemDialogVisible.value = true;
  };

  const confirmItemDialog = async (value: DictSaveItem) => {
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

  // 整体提交前的校验
  const validate = (): string | null => {
    if (!rows.value.length) return '请至少添加一条字典项';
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
      const ok = await batchSaveDict({
        dataType: props.category.code,
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        dictList: rows.value.map(({ rowKey: _k, ...rest }) => rest),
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
  .batch-dict-category {
    margin-bottom: 12px;
    padding: 12px 16px;
    background: var(--sp-color-fill-subtle);
    border-radius: 4px;
  }

  .batch-dict-toolbar {
    display: flex;
    align-items: center;
    margin-bottom: 12px;
  }

  .batch-dict-table {
  }
</style>
