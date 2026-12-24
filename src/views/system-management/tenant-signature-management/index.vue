<template>
  <div class="tenant-signature-page page-fill">
    <SpQueryForm v-model="query" class="page-fixed" :config="queryConfig" @event="handleQueryEvent" />
    <div class="tenant-signature-table-host page-table-host">
      <SpTable
        v-model:page-param="pagination"
        :scrollbar="true"
        auto-height="container"
        :data="rows"
        :loading="loading"
        pagination
        :total="total"
        :config="tableConfig"
        @event="handleEvent"
      >
        <template #secret="{ record }">
          {{ record.accessKeyConfigured ? record.accessKeySecretMasked || '******' : '未配置' }}
        </template>
        <template #status="{ record }">{{ record.status ? '启用' : '禁用' }}</template>
      </SpTable>
    </div>
    <SpEditModal
      v-if="editing"
      v-model:open="editing"
      :title="editTitle"
      :data="editData"
      :config="editConfig"
      :exclude-submit-fields="['accessKeySecretMasked', 'accessKeyConfigured', 'createdBy', 'createdAt', 'updatedBy', 'updatedAt']"
      @event="handleEvent"
    />
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, ref } from 'vue';
  import type { FormRecord, TableRecord } from '@sparkzxl/shared-types';
  import { useEventHandle } from '@sparkzxl/ui-components';
  import { message } from 'antdv-next';
  import { tenantSignatureDelete, tenantSignaturePage } from '@/api/tenant-signature';
  import type { TenantSignatureRow } from '@/api/tenant-signature';
  import type { PageParam } from '@/types/global';
  import configSource from '@/pageconfig/tenant-signature.json';

  const config = configSource as { queryForm: FormRecord; tableConfig: TableRecord; editForm: FormRecord };
  const queryConfig = config.queryForm;
  const tableConfig = config.tableConfig;
  const editConfig = computed(() => {
    const form = JSON.parse(JSON.stringify(config.editForm)) as FormRecord;
    // 新增必须设置 Secret；编辑详情不回传明文，留空或掩码均保留原值。
    form.fieldList = form.fieldList.map((field) =>
      field.fieldCode === 'accessKeySecret' ? { ...field, required: !editData.value.id } : field,
    );
    return form;
  });

  const query = ref<Record<string, unknown>>({});
  const pagination = ref<PageParam>({ current: 1, size: 10 });
  const rows = ref<TenantSignatureRow[]>([]);
  const total = ref(0);
  const loading = ref(false);
  const editing = ref(false);
  const editTitle = ref('');
  const editData = ref<Record<string, unknown>>({});

  const buildQuery = () =>
    Object.fromEntries(
      Object.entries(query.value)
        .filter(([, value]) => value !== '' && value != null)
        .map(([key, value]) => [key, key === 'status' ? value === true || value === 'true' : value]),
    );

  const fetchData = async () => {
    loading.value = true;
    try {
      const result = await tenantSignaturePage(pagination.value, buildQuery());
      rows.value = result.records || [];
      total.value = Number(result.total) || 0;
      const lastPage = Math.max(1, Math.ceil(total.value / pagination.value.size));
      if (pagination.value.current > lastPage) {
        pagination.value.current = lastPage;
        await fetchData();
      }
    } catch {
      rows.value = [];
      total.value = 0;
      message.error('加载签名密钥失败，请重试');
    } finally {
      loading.value = false;
    }
  };

  const search = () => {
    pagination.value.current = 1;
    return fetchData();
  };

  const add = () => {
    editTitle.value = '新增签名密钥';
    editData.value = {
      signAlgorithm: 'SPARK1-HMAC-SHA256',
      keyVersion: 1,
      status: true,
      accessKeySecret: '',
    };
    editing.value = true;
  };

  const edit = (row: TenantSignatureRow) => {
    // 详情由 EditModal 的加载事件获取；新建对象避免同一行二次编辑不回填。
    editData.value = { id: row.id, accessKeySecret: '' };
    editTitle.value = '编辑签名密钥';
    editing.value = true;
  };

  const remove = async (row: TenantSignatureRow) => {
    if (await tenantSignatureDelete(row.id)) {
      message.success('删除成功');
      await fetchData();
    }
  };

  const handleQueryEvent = useEventHandle({
    search,
    reset: () => {
      query.value = {};
      return search();
    },
  });

  const handleEvent = useEventHandle({
    add,
    edit,
    delete: remove,
    search: fetchData,
    reset: () => {
      query.value = {};
      return search();
    },
    success: fetchData,
    afterClose: () => {
      editing.value = false;
      editData.value = {};
    },
  });

  onMounted(fetchData);
</script>

<style scoped lang="less">
  .tenant-signature-page__hint {
    margin-bottom: 16px;
  }
</style>
