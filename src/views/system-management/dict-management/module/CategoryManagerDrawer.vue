<template>
  <!-- antdv-next 的 Drawer 用 size 替代 width；给数字，避免字符串 px 触发兼容告警 -->
  <SpADrawer :open="open" :size="760" title="字典类型管理" placement="right" @close="handleClose">
    <template #extra>
      <SpAButton color="primary" variant="solid" @click="createCategory">
        <template #icon><SpIcon name="PlusOutlined" /></template>
        新建类型
      </SpAButton>
    </template>

    <!-- 类型量级有限，沿用一次全量加载和本地搜索；表格高度自适应抽屉剩余空间（固定 scroll.y 会在高视口下留大块空白、观感像抽屉在伸缩） -->
    <div class="category-manager__body">
      <SpAInputSearch v-model:value="keyword" class="category-search" placeholder="搜索类型名称 / 编码" allow-clear />

      <SpATable
        class="category-manager__table"
        :data-source="filteredCategories"
        :loading="loading"
        :pagination="false"
        :scroll="{ y: tableScrollY }"
        row-key="id"
        size="small"
        :columns="columns"
      >
        <template #emptyText>
          <SpAEmpty :description="keyword ? '没有匹配的字典类型' : '暂无字典类型'" />
        </template>
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'code'">
            <SpCopyText :text="record.code" />
          </template>
          <template v-if="column.key === 'type'">
            <SpATag :color="record.type === 'system' ? 'blue' : 'default'">{{ typeLabel(record.type) }}</SpATag>
          </template>
          <template v-if="column.key === 'status'">
            <SpATag :color="record.status ? 'success' : 'default'">{{ record.status ? '启用' : '停用' }}</SpATag>
          </template>
          <template v-if="column.key === 'operation'">
            <SpASpace :size="4">
              <SpAButton color="primary" variant="text" size="small" @click="editCategory(record)">编辑</SpAButton>
              <SpADivider vertical />
              <SpAPopconfirm
                title="删除后该类型下的字典项将不可用，确定删除？"
                ok-text="删除"
                :ok-button-props="{ color: 'danger', variant: 'solid' }"
                @confirm="removeCategory(record)"
              >
                <SpAButton color="danger" variant="text" size="small">删除</SpAButton>
              </SpAPopconfirm>
            </SpASpace>
          </template>
        </template>
      </SpATable>
    </div>

    <SpEditModal v-model:open="editVisible" :title="editTitle" :data="editParam" :config="editConfig" @event="handleEditEvent" />
  </SpADrawer>
</template>

<script lang="ts" setup>
  import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
  import { message as Message } from 'antdv-next';
  import { useEventHandle } from '@sparkzxl/ui-components';
  import type { FormRecord } from '@/types';
  import { deleteCategory, dictCategoryList } from '@/api/dict';
  import categoryEditConfig from './data-config-category.json';

  const props = defineProps<{ open: boolean }>();
  const emit = defineEmits<{ (e: 'changed'): void; (e: 'update:open', value: boolean): void }>();

  const loading = ref(false);
  const categories = ref<any[]>([]);
  const keyword = ref('');
  const editVisible = ref(false);
  const editTitle = ref('新建字典类型');
  const editParam = ref<Record<string, unknown>>({});
  const editConfig = categoryEditConfig as unknown as FormRecord;

  const columns = [
    { title: '类型编码', dataIndex: 'code', key: 'code', width: 200 },
    { title: '类型名称', dataIndex: 'name', key: 'name', width: 180 },
    { title: '配置类型', dataIndex: 'type', key: 'type', width: 90 },
    { title: '状态', dataIndex: 'status', key: 'status', width: 80 },
    { title: '操作', key: 'operation', width: 150, align: 'center' },
  ] as any[];

  const TYPE_LABELS: Record<string, string> = { system: '系统', business: '业务' };
  const typeLabel = (type: string) => TYPE_LABELS[type] || type || '-';

  const filteredCategories = computed(() => {
    const keywordValue = keyword.value.trim().toLowerCase();
    if (!keywordValue) return categories.value;
    return categories.value.filter((item: any) => `${item.name || ''} ${item.code || ''}`.toLowerCase().includes(keywordValue));
  });

  // 抽屉满高（视口高）；表格滚动高度跟随视口自适应，替代写死的 420，避免高视口下表格下方留白/伸缩观感。
  // 扣减项：抽屉 header(约55) + body 上下 padding(约48) + 搜索框(约40) + 表头(约39)，再留 12 余量。
  const viewportHeight = ref(typeof window === 'undefined' ? 800 : window.innerHeight);
  const tableScrollY = computed(() => Math.max(240, viewportHeight.value - 242));

  const handleResize = () => {
    viewportHeight.value = window.innerHeight;
  };
  onMounted(() => window.addEventListener('resize', handleResize));
  onUnmounted(() => window.removeEventListener('resize', handleResize));

  const load = async () => {
    loading.value = true;
    try {
      categories.value = (await dictCategoryList({})) || [];
    } finally {
      loading.value = false;
    }
  };

  const createCategory = () => {
    editTitle.value = '新建字典类型';
    editParam.value = {};
    editVisible.value = true;
  };

  const editCategory = (record: any) => {
    editTitle.value = `修改字典类型【${record.name}】`;
    editParam.value = { ...record };
    editVisible.value = true;
  };

  const reload = async () => {
    await load();
    emit('changed');
  };

  const removeCategory = async (record: any) => {
    const data = await deleteCategory({ id: record.id });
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
  .category-manager__body {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .category-search {
    flex: none;
    margin-bottom: 12px;
  }

  .category-manager__table {
    flex: 1;
    min-height: 0;
  }
</style>
