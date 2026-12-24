<template>
  <div class="tenant-management page-fill">
    <SpQueryForm v-model="queryParam" class="page-fixed" :config="queryFormConfig" @event="handleEvent" />

    <SpASpin :spinning="Boolean(loading)" class="tenant-management__content">
      <SpARow :gutter="[12, 12]">
        <SpACol v-if="isMasterContext" :xs="24" :sm="12" :xl="6">
          <SpMetaCard :show-actions="false" @click="addData">
            <div class="tenant-create-card" :style="{ height: metaCardHeight }">
              <span class="create-plus-badge"><SpIcon name="icon-plus" /></span>
              <span class="tenant-create-card__title">新建租户</span>
            </div>
          </SpMetaCard>
        </SpACol>

        <SpACol v-for="item in tableData" :key="item.tenantId" :xs="24" :sm="12" :xl="6">
          <SpMetaCard
            :show-actions="false"
            :meta="{
              title: item.name,
              status: item.status,
              statusName: item.statusName,
              showStatusIcon: true,
              height: metaCardHeight,
              descriptions: [
                { label: '租户ID', value: item.tenantId },
                { label: '用户数量', value: item.userCount ?? 0 },
              ],
            }"
          >
            <template #title="{ meta }">
              <span class="tenant-avatar" :style="getTenantAvatarStyle(item)" aria-hidden="true">
                {{ getTenantInitial(item) }}
              </span>
              <span class="tenant-card-title" :title="meta.title">{{ meta.title }}</span>
              <SpATag v-if="meta.status" color="success">
                <template #icon><SpIcon name="icon-check-circle-fill" /></template>
                {{ meta.statusName || '启用' }}
              </SpATag>
              <SpATag v-else color="red">
                <template #icon><SpIcon name="icon-check-circle-fill" /></template>
                {{ meta.statusName || '禁用' }}
              </SpATag>
            </template>
            <template #actions>
              <SpAButton v-if="item.tenantId === 'master'" block disabled>
                <SpIcon name="icon-lock" />
                禁止删除 MASTER
              </SpAButton>
              <SpASpace v-else justify="center">
                <SpAButton size="middle" color="primary" variant="solid" :disabled="!isMasterContext" @click.stop="editData(item)">
                  <template #icon><SpIcon name="icon-edit" /></template>
                  编辑
                </SpAButton>
                <SpAButton size="middle" color="danger" variant="dashed" :disabled="!isMasterContext" @click.stop="deleteData(item)">
                  <template #icon><SpIcon name="icon-delete" /></template>
                  删除
                </SpAButton>
              </SpASpace>
            </template>
          </SpMetaCard>
        </SpACol>
      </SpARow>
    </SpASpin>

    <div class="global-table-pagination page-fixed">
      <SpAPagination
        :current="pageParam.current"
        :page-size="pageParam.size"
        :total="pageTotal"
        :show-total="(total: number) => `共 ${total} 条`"
        @change="pageCurrentChange"
      />
    </div>

    <SpEditModal v-model:open="editFormVisible" :title="editFormTitle" :data="editParam" :config="editFormConfig" @event="handleEvent" />
    <DeleteConfirmModal
      v-if="currentDeleteRow"
      v-model:open="deleteModalVisible"
      :tenant-id="currentDeleteRow.tenantId"
      :row-id="currentDeleteRow.id"
      @success="fetchData"
    />
  </div>
</template>

<script lang="ts" setup>
  import { computed, onMounted, ref } from 'vue';
  import { message as Message } from 'antdv-next';
  import { SpMetaCard, useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import { tenantContext } from '@/utils/tenant-context';
  import { page } from '@/api/tenant';
  import jsonConfig from '@/pageconfig/tenant.json';
  import type { FormRecord } from '@/types';
  import type { PageParam } from '@/types/global';
  import DeleteConfirmModal from '@/components/tenant-setting/DeleteConfirmModal.vue';
  import dataConfig from './module/data-config.json';
  import { resolveDependencies } from './module/data-handlers';

  defineOptions({ name: 'TenantManagement' });

  const { loading, setLoading } = useLoading(true);
  const tableData = ref<any[]>([]);
  const editFormTitle = ref('新建租户');
  const editFormVisible = ref(false);
  const editParam = ref<Record<string, unknown>>({});
  const editFormConfig = ref<FormRecord>();
  const deleteModalVisible = ref(false);
  const currentDeleteRow = ref<any>(null);
  const metaCardHeight = '150px';
  const isMasterContext = computed(() => tenantContext.tenantId === 'master');
  const TENANT_AVATAR_GRADIENTS = [
    'linear-gradient(135deg, #12bff1 0%, #116bfb 100%)',
    'linear-gradient(135deg, #8b5cf6 0%, #6517ee 100%)',
    'linear-gradient(135deg, #34d399 0%, #0ea5a4 100%)',
    'linear-gradient(135deg, #fbbf24 0%, #f97316 100%)',
    'linear-gradient(135deg, #f472b6 0%, #db2777 100%)',
  ];

  const getTenantInitial = (item: Record<string, unknown>) => {
    const source = String(item.name ?? item.tenantId ?? '');
    const initial = source.trim().charAt(0);
    return initial ? initial.toUpperCase() : '#';
  };

  const getTenantAvatarStyle = (item: Record<string, unknown>) => {
    const key = String(item.tenantId ?? item.name ?? '');
    const hash = Array.from(key).reduce((total, char) => (total * 31 + char.charCodeAt(0)) % 9973, 7);
    return { background: TENANT_AVATAR_GRADIENTS[hash % TENANT_AVATAR_GRADIENTS.length] };
  };

  const queryParam = ref({});
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const pageParam = ref<PageParam>({ current: 1, size: 11 });
  const pageTotal = ref(0);

  const fetchData = async () => {
    setLoading(true);
    try {
      const pageData = await page(pageParam.value, queryParam.value);
      tableData.value = pageData.records;
      pageTotal.value = Number.parseInt(String(pageData.total), 10);
    } catch {
      Message.error('加载租户列表失败');
    } finally {
      setLoading(false);
    }
  };

  const pageCurrentChange = (current: number) => {
    pageParam.value.current = current;
    void fetchData();
  };

  const search = () => {
    pageParam.value.current = 1;
    void fetchData();
  };

  const addData = () => {
    editFormTitle.value = '新建租户';
    editParam.value = {};
    editFormVisible.value = true;
  };

  const editData = (row: Record<string, unknown>) => {
    editFormTitle.value = '修改租户';
    editParam.value = { ...row };
    editFormVisible.value = true;
  };

  const deleteData = (row: any) => {
    currentDeleteRow.value = row;
    deleteModalVisible.value = true;
  };

  const closeModal = () => {
    editFormVisible.value = false;
    editParam.value = {};
  };

  const handleEvent = useEventHandle({
    add: addData,
    edit: editData,
    delete: deleteData,
    success: fetchData,
    search,
    afterClose: closeModal,
  });

  onMounted(() => {
    editFormConfig.value = resolveDependencies(dataConfig as unknown as FormRecord);
    void fetchData();
  });
</script>

<style scoped lang="less">
  .tenant-management {
    overflow-x: hidden;
  }

  .tenant-management__content {
    display: block;
    flex: 1 1 0;
    min-height: 200px;
    overflow-y: auto;
  }

  .tenant-create-card {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    border-radius: 4px;

    &__title {
      color: var(--sp-color-text-primary);
      font-size: 16px;
      font-weight: 600;
      line-height: 24px;
      white-space: nowrap;
    }
  }

  .tenant-avatar {
    display: inline-grid;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    margin-right: 12px;
    color: #fff;
    font-size: 16px;
    font-weight: 600;
    line-height: 1;
    place-items: center;
    border-radius: 12px;
  }

  .tenant-card-title {
    overflow: hidden;
    margin-right: 10px;
    color: var(--sp-color-text-primary);
    font-size: 16px;
    font-weight: 600;
    line-height: 24px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .global-table-pagination {
    padding-top: 10px;
  }
</style>
