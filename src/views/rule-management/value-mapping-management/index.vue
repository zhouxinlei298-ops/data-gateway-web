<template>
  <div class="value-mapping-management">
    <div :class="['vm-workspace', { 'vm-workspace--with-rules': rulePanelVisible }]">
      <section class="vm-main">
        <header class="vm-main__head">
          <div>
            <h3>值映射管理</h3>
            <span>一条规则对应多条源值与目标值映射。</span>
          </div>
          <SpAButton class="vm-head-btn" @click="rulePanelVisible = !rulePanelVisible">
            <template #icon>
              <SpIcon name="SettingOutlined" />
            </template>
            规则管理
          </SpAButton>
        </header>
        <div class="vm-query">
          <SpASelect
            v-model:value="queryParam.valueMappingId"
            class="vm-query__rule"
            :options="ruleOptions"
            :disabled="!rules.length"
            placeholder="请选择值映射规则"
          />
          <SpAInput
            v-model:value="queryParam.sourceValue"
            class="vm-query__input"
            placeholder="源值"
            allow-clear
            @press-enter="searchItems"
          />
          <SpAInput
            v-model:value="queryParam.targetValue"
            class="vm-query__input"
            placeholder="目标值"
            allow-clear
            @press-enter="searchItems"
          />
          <SpAButton color="primary" variant="solid" class="vm-query__btn" :disabled="!currentRule" @click="searchItems"> 查询 </SpAButton>
          <SpAButton color="primary" variant="solid" class="vm-query__btn" :disabled="!currentRule" @click="addData">
            批量新建映射项
          </SpAButton>
        </div>
        <div class="vm-table-wrap">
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
            <template #sourceToTarget="{ record }">
              <span class="vm-pair">
                <code class="vm-code" :title="String(record.sourceValue ?? '')">{{ record.sourceValue ?? '-' }}</code>
                <span class="vm-pair__arrow" aria-hidden="true">→</span>
                <code class="vm-code vm-code--target" :title="String(record.targetValue ?? '')">{{ record.targetValue ?? '-' }}</code>
              </span>
            </template>
            <template #updatedAt="{ record }">
              <span>{{ record.updatedAt || '-' }}</span>
            </template>
          </SpTable>
        </div>
        <footer class="vm-main__foot">
          <span>当前规则：{{ currentRule?.mappingName || '未选择规则' }}</span>
          <span>共 {{ pageTotal }} 项</span>
        </footer>
      </section>

      <ValueMappingRulePanel
        v-if="rulePanelVisible"
        class="vm-rule-drawer"
        :rules="rules"
        :active-rule-id="queryParam.valueMappingId"
        @select="selectRule"
        @changed="onRuleChanged"
        @close="rulePanelVisible = false"
      />
    </div>

    <SpEditModal
      v-model:open="editFormVisible"
      :title="editFormTitle"
      :data="editParam"
      :config="editFormConfig"
      @event="handleTableEvent"
    />
    <BatchItemEditModal
      v-model:open="batchEditVisible"
      :title="batchEditTitle"
      :category="currentRule || {}"
      @success="refreshAfterMutation"
    />
  </div>
</template>

<script lang="ts" setup>
  import { computed, ref } from 'vue';
  import { message as Message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import type { FormRecord, TableRecord } from '@/types';
  import type { PageParam } from '@/types/global';
  import itemJsonConfig from '@/pageconfig/value-mapping-item.json';
  import { list as valueMappingList } from '@/api/value-mapping';
  import { pageItem, deleteById as deleteItem } from '@/api/value-mapping-item';
  import itemEditConfig from './module/data-config-item.json';
  import BatchItemEditModal from './module/BatchItemEditModal.vue';
  import ValueMappingRulePanel from './module/ValueMappingRulePanel.vue';

  const { loading, setLoading } = useLoading(true);
  const tableData = ref<any[]>([]);
  const pageTotal = ref(0);
  const pageParam = ref<PageParam>({ current: 1, size: 20 });
  const queryParam = ref<{
    valueMappingId?: string | number;
    sourceValue?: string;
    targetValue?: string;
  }>({});
  const rules = ref<any[]>([]);
  const rulePanelVisible = ref(true);

  const { tableConfig } = itemJsonConfig as unknown as { tableConfig: TableRecord };
  const ruleOptions = computed(() =>
    rules.value.map((item: any) => ({
      label: item.mappingName || item.mappingCode || `规则 ${item.id}`,
      value: item.id,
    })),
  );
  const ruleMap = computed(() => {
    const map = new Map<string, any>();
    rules.value.forEach((item: any) => map.set(String(item.id), item));
    return map;
  });
  const currentRule = computed(() => ruleMap.value.get(String(queryParam.value.valueMappingId || '')) || null);

  const batchEditVisible = ref(false);
  const batchEditTitle = computed(() => `批量新建映射项【${currentRule.value?.mappingName || '未选择规则'}】`);
  const editFormVisible = ref(false);
  const editFormTitle = ref('新建映射项');
  const editParam = ref<Record<string, unknown>>({});
  const editFormConfig = itemEditConfig as unknown as FormRecord;

  const buildQuery = () => ({
    sourceValue: String(queryParam.value.sourceValue ?? '').trim() || undefined,
    targetValue: String(queryParam.value.targetValue ?? '').trim() || undefined,
    valueMappingId: queryParam.value.valueMappingId,
  });

  const applyDefaultRule = () => {
    if (rules.value.length && !rules.value.some((item: any) => String(item.id) === String(queryParam.value.valueMappingId))) {
      queryParam.value = { ...queryParam.value, valueMappingId: rules.value[0].id };
    }
  };

  const getItemList = async () => {
    if (!queryParam.value.valueMappingId) {
      tableData.value = [];
      pageTotal.value = 0;
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await pageItem(pageParam.value, buildQuery());
      tableData.value = res.records || [];
      pageTotal.value = Number.parseInt(String(res.total ?? 0), 10) || 0;
    } finally {
      setLoading(false);
    }
  };

  const loadRules = async () => {
    const data = await valueMappingList({});
    rules.value = Array.isArray(data) ? data : [];
  };

  const searchItems = () => {
    pageParam.value.current = 1;
    return getItemList();
  };

  const selectRule = (id: string | number) => {
    queryParam.value = { ...queryParam.value, valueMappingId: id };
    pageParam.value.current = 1;
    getItemList();
  };

  const onRuleChanged = async () => {
    await loadRules();
    applyDefaultRule();
    await getItemList();
  };

  const refreshAfterMutation = async () => {
    await getItemList();
    const maxPage = Math.max(1, Math.ceil(pageTotal.value / (pageParam.value.size || 20)));
    if (pageParam.value.current > maxPage) {
      pageParam.value.current = maxPage;
      await getItemList();
    }
  };

  const addData = () => {
    if (!currentRule.value?.id) {
      Message.warning('请先选择具体规则，再批量新建映射项');
      return;
    }
    batchEditVisible.value = true;
  };

  const deleteData = async (row: any) => {
    const data = await deleteItem({ id: row.id });
    if (data) {
      Message.success('删除成功');
      await refreshAfterMutation();
    } else {
      Message.error('删除失败');
    }
  };

  const editData = (row: any) => {
    editFormTitle.value = `修改映射项【${currentRule.value?.mappingName || currentRule.value?.mappingCode || '-'}】`;
    editParam.value = { ...row };
    editFormVisible.value = true;
  };

  const handleTableEvent = useEventHandle({
    delete: deleteData,
    edit: editData,
    success: refreshAfterMutation,
    search: getItemList,
    afterClose: () => {
      editFormVisible.value = false;
      editParam.value = {};
    },
  });

  const bootstrap = async () => {
    await loadRules();
    applyDefaultRule();
    await getItemList();
  };
  bootstrap();
</script>

<style lang="less" scoped>
  .value-mapping-management {
    position: absolute;
    inset: 0;
    min-height: 420px;
  }

  .vm-workspace {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
    height: 100%;
    min-height: 0;
  }

  .vm-workspace--with-rules {
    grid-template-columns: minmax(0, 1fr) 318px;
  }

  .vm-main {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    border: 1px solid var(--sp-color-border-default);
    border-radius: var(--sp-border-radius-large);
    background: var(--sp-color-surface-container);
  }

  .vm-main__head {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 12px 14px;
    border-bottom: 1px solid var(--sp-color-border-default);
  }

  .vm-main__head h3 {
    margin: 0;
    color: var(--sp-color-text-primary);
    font-size: 15px;
    line-height: 22px;
  }

  /* 只限定标题列里的副标题 span：裸 span 会命中 header 内按钮的 .anticon 图标，
      用 display:block + 18px 行高覆盖图标官方的 inline-flex/line-height:0，导致图标下沉 */
  .vm-main__head > div > span {
    display: block;
    margin-top: 2px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .vm-head-btn {
    flex: 0 0 auto;
    height: 28px;
    font-size: 12px;
  }

  .vm-query {
    display: flex;
    flex: 0 0 auto;
    flex-wrap: wrap;
    gap: 7px;
    padding: 10px 12px;
    border-bottom: 1px solid var(--sp-color-border-default);
    background: var(--sp-color-fill-subtle);
  }

  .vm-query__rule {
    width: 170px;
  }

  .vm-query__input {
    width: 130px;
    height: 32px;
  }

  .vm-query__btn {
    height: 32px;
    font-size: 12px;
  }

  .vm-table-wrap {
    flex: 1 1 0;
    min-height: 0;
  }

  .vm-main__foot {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 9px 12px;
    border-top: 1px solid var(--sp-color-border-default);
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .vm-rule-drawer {
    min-height: 0;
  }

  .vm-pair {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    max-width: 100%;
    min-width: 0;
  }

  .vm-pair .vm-code {
    max-width: 132px;
  }

  .vm-pair__arrow {
    flex: 0 0 auto;
    color: var(--sp-color-text-quaternary);
  }

  .vm-code {
    display: inline-block;
    max-width: 100%;
    overflow: hidden;
    padding: 2px 6px;
    color: var(--sp-color-text-secondary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    line-height: 18px;
    text-overflow: ellipsis;
    white-space: nowrap;
    background: var(--sp-color-fill-subtle);
    border-radius: var(--sp-border-radius-base);
    vertical-align: middle;
  }

  /* 目标值用主色，与中性源值形成「源 → 目标」方向感（置于基类后，保证覆盖） */
  .vm-code--target {
    color: var(--sp-primary-6);
    background: var(--sp-primary-soft);
  }

  @media (max-width: 1180px) {
    .vm-workspace--with-rules {
      grid-template-columns: minmax(0, 1fr);
    }

    .vm-rule-drawer {
      min-height: 360px;
    }
  }

  @media (max-width: 760px) {
    .vm-main__head {
      align-items: flex-start;
      flex-direction: column;
    }

    .vm-query__rule,
    .vm-query__input {
      width: 100%;
    }
  }
</style>
