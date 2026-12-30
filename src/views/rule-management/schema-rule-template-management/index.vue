<template>
  <div class="srt-page page-fill">
    <div class="srt-filters page-fixed">
      <SpASegmented v-if="wide" class="srt-filters__kinds" :value="kind" :options="kindOptions" @change="changeKind" />
      <SpASelect v-else class="srt-filters__kind-select" :value="kind" :options="kindOptions" aria-label="骨架" @change="changeKind" />
    </div>
    <SpQueryForm v-model="queryParam" class="page-fixed" :config="queryFormConfig" reset-trigger-search @event="handleQueryEvent" />
    <div class="srt-table page-table-host">
      <SpTable
        v-if="loading || tableData.length"
        v-model:page-param="pageParam"
        :scrollbar="true"
        auto-height="container"
        :data="tableData"
        :loading="loading"
        pagination
        :total="pageTotal"
        :config="tableConfig"
        @event="handleTableEvent"
      >
        <template #templateName="{ record }">
          <span class="srt-name" :class="{ 'srt-name--new': record.templateCode === highlightCode }">
            <SpATooltip v-if="record.builtin" title="内置模板不可修改、不可停用，可复制后调整">
              <span class="srt-lock">
                <svg class="srt-lock__icon" width="12" height="13" viewBox="0 0 12 13" fill="none" aria-hidden="true">
                  <rect class="srt-lock__body" x="1" y="5.5" width="10" height="7" rx="1.5" />
                  <path class="srt-lock__shackle" d="M3.5 5.5V4a2.5 2.5 0 0 1 5 0v1.5" stroke-width="1.4" />
                </svg>
              </span>
            </SpATooltip>
            <span class="srt-name__text" :title="record.templateName">{{ record.templateName }}</span>
          </span>
        </template>
        <template #templateCode="{ record }">
          <span class="srt-code" :title="String(record.templateCode || '')">
            <SpCopyText :text="String(record.templateCode || '')" />
          </span>
        </template>
        <template #vendorName="{ record }">
          <SpATag :color="record.vendorName ? 'processing' : 'default'">{{ record.vendorName || '通用' }}</SpATag>
        </template>
        <template #typeLabel="{ record }">
          <SpATooltip v-if="record.typeDescription" :title="record.typeDescription">
            <span class="srt-type">{{ record.typeLabel }}</span>
          </SpATooltip>
          <span v-else class="srt-type">{{ record.typeLabel }}</span>
        </template>
        <template #reference="{ record }">
          <button v-if="record.referenceCount > 0" type="button" class="srt-link" @click="openDetail(record, 'references')">
            {{ referenceLabel(record) }}
          </button>
          <span v-else class="srt-muted">—</span>
        </template>
        <template #status="{ record }">
          <SpATooltip v-if="lockReason(record)" :title="lockReason(record)">
            <span class="srt-status">
              <SpASwitch :checked="record.status" disabled />
              <span v-if="!record.builtin" class="srt-status__hint">被依赖</span>
            </span>
          </SpATooltip>
          <SpAPopconfirm v-else :title="record.status ? '确认停用该模板？' : '确认启用该模板？'" @confirm="toggleStatus(record)">
            <SpASwitch :checked="record.status" checked-children="启用" un-checked-children="停用" />
          </SpAPopconfirm>
        </template>
        <template #operation="{ record }">
          <SpASpace size="small">
            <SpAButton size="small" variant="text" color="primary" @click="openDetail(record)">详情</SpAButton>
            <SpAButton v-if="canEdit(record)" size="small" variant="text" color="primary" @click="editData(record)"> 编辑 </SpAButton>
            <SpAButton v-else size="small" variant="text" color="primary" @click="copyData(record)">复制</SpAButton>
          </SpASpace>
        </template>
      </SpTable>
      <SpEmptyState v-else title="还没有这一类的模板" description="新建一个模板，或从内置模板复制后调整。">
        <template #action>
          <SpAButton color="primary" variant="solid" @click="addData">新建模板</SpAButton>
        </template>
      </SpEmptyState>
    </div>
    <SchemaRuleHelpModal v-model:open="helpVisible" />
    <SchemaRuleTemplateDetailModal v-model:open="detailVisible" :data="detailData" :tab="detailTab" @copy="copyData" @switched="refresh" />
    <SchemaRuleTemplateEditModal
      v-model:open="wizardVisible"
      :title="wizardTitle"
      :kind="kind"
      :vendors="vendorNames"
      :data="wizardData"
      :copy="wizardCopy"
      @saved="onSaved"
      @request-copy="copyData(wizardData)"
    />
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, ref } from 'vue';
  import { message } from 'antdv-next';
  import { useWindowSize } from '@vueuse/core';
  import { SpASegmented, useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import type { TableRecord } from '@sparkzxl/shared-types';
  import type { FormRecord } from '@/types';
  import jsonConfig from '@/pageconfig/schema-rule-template.json';
  import type { PageParam } from '@/types/global';
  import { list, page, updateStatus, type SchemaRuleTemplateInput, type SchemaRuleTemplateVO } from '@/api/schema-rule-template';
  import { errorText, kinds, lockReason, referenceLabel } from './utils';
  import { useSkeletonRegistry } from './module/skeleton-registry';
  import SchemaRuleHelpModal from './module/SchemaRuleHelpModal.vue';
  import SchemaRuleTemplateDetailModal from './module/SchemaRuleTemplateDetailModal.vue';
  import SchemaRuleTemplateEditModal from './module/SchemaRuleTemplateEditModal.vue';

  type Row = SchemaRuleTemplateVO & { typeLabel: string; typeDescription: string; versionLabel: string };

  const { loading, setLoading } = useLoading(true);
  const registry = useSkeletonRegistry();
  const { width } = useWindowSize();
  const wide = computed(() => width.value >= 900);

  const tableConfig = jsonConfig.tableConfig as TableRecord;
  const kind = ref(kinds[0].value);
  const queryParam = ref<{ vendorName?: string; status?: boolean; keyword?: string }>({});
  const queryFormConfig = computed(() => {
    const base = jsonConfig.queryForm as unknown as FormRecord;
    return {
      ...base,
      fieldList: (base.fieldList || []).map((field) =>
        field.fieldCode === 'vendorName' ? { ...field, datasource: { type: 'local', data: vendorOptions.value } } : field,
      ),
    } as unknown as FormRecord;
  });
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const pageTotal = ref(0);
  const tableData = ref<Row[]>([]);
  const allRows = ref<SchemaRuleTemplateVO[]>([]);
  const highlightCode = ref('');

  const helpVisible = ref(false);
  const detailVisible = ref(false);
  const detailData = ref<SchemaRuleTemplateVO>();
  const detailTab = ref('basic');
  const wizardVisible = ref(false);
  const wizardTitle = ref('新建结构规则模板');
  const wizardData = ref<SchemaRuleTemplateVO>();
  const wizardCopy = ref(false);

  // 分段括号内是启用中的模板数；规约方候选取已有模板的去重值。
  const enabledCounts = computed(() => {
    const counts: Record<string, number> = {};
    for (const row of allRows.value) {
      if (row.status) counts[row.schemaKind] = (counts[row.schemaKind] || 0) + 1;
    }
    return counts;
  });
  const kindOptions = computed(() =>
    kinds.map((item) => ({ label: `${item.label}（${enabledCounts.value[item.value] || 0}）`, value: item.value })),
  );
  const vendorNames = computed(() => [...new Set(allRows.value.map((row) => (row.vendorName || '').trim()).filter(Boolean))].sort());
  const vendorOptions = computed(() => vendorNames.value.map((name) => ({ label: name, value: name })));

  function normalize(row: SchemaRuleTemplateVO): Row {
    return {
      ...row,
      typeLabel: registry.labelOf(row.schemaKind, row.skeletonType) || '-',
      typeDescription: registry.descriptionOf(row.schemaKind, row.skeletonType),
      versionLabel: `v${row.version ?? 1}`,
    };
  }

  async function fetchAll() {
    try {
      const rows = await list({});
      allRows.value = Array.isArray(rows) ? rows : [];
    } catch (error) {
      allRows.value = [];
      message.error(errorText(error));
    }
  }

  async function fetchData() {
    setLoading(true);
    try {
      const data = await page(pageParam.value, {
        schemaKind: kind.value,
        vendorName: queryParam.value.vendorName || undefined,
        status: queryParam.value.status,
        keyword: queryParam.value.keyword?.trim() || undefined,
      });
      tableData.value = (data.records || []).map(normalize);
      pageTotal.value = Number.parseInt(`${data.total ?? 0}`, 10) || 0;
    } catch (error) {
      tableData.value = [];
      pageTotal.value = 0;
      message.error(errorText(error));
    } finally {
      setLoading(false);
    }
  }

  async function refresh() {
    await Promise.all([fetchAll(), fetchData()]);
  }

  function search() {
    pageParam.value.current = 1;
    return fetchData();
  }

  function reset() {
    queryParam.value = {};
    return search();
  }

  const handleQueryEvent = useEventHandle({ search, reset });

  function changeKind(value: unknown) {
    const next = String(value || '');
    if (!next || next === kind.value) return;
    kind.value = next;
    highlightCode.value = '';
    search();
  }

  function canEdit(row: SchemaRuleTemplateVO) {
    // 内置不可编辑；被依赖的自定义模板仍可进入编辑，弹窗内结构锁定，仅名称、规约方、排序、备注可改。
    return !row.builtin;
  }

  function addData() {
    wizardTitle.value = '新建结构规则模板';
    wizardData.value = undefined;
    wizardCopy.value = false;
    wizardVisible.value = true;
  }

  function editData(row: SchemaRuleTemplateVO) {
    wizardTitle.value = '编辑结构规则模板';
    wizardData.value = { ...row };
    wizardCopy.value = false;
    wizardVisible.value = true;
  }

  function copyData(row?: SchemaRuleTemplateVO) {
    if (!row) return;
    wizardTitle.value = '复制为新模板';
    wizardData.value = { ...row };
    wizardCopy.value = true;
    wizardVisible.value = true;
  }

  function openDetail(row: SchemaRuleTemplateVO, tab = 'basic') {
    // 浅拷贝防引用复用（AGENTS.md EditModal/Detail 防坑约定）
    detailData.value = { ...row };
    detailTab.value = tab;
    detailVisible.value = true;
  }

  async function toggleStatus(row: SchemaRuleTemplateVO) {
    try {
      const ok = await updateStatus({ id: row.id, status: !row.status });
      if (ok === false) throw new Error('操作失败，请重试');
      message.success(row.status ? '已停用' : '已启用');
      await refresh();
    } catch (error) {
      message.error(errorText(error));
    }
  }

  async function onSaved(payload: SchemaRuleTemplateInput) {
    wizardVisible.value = false;
    kind.value = payload.schemaKind;
    highlightCode.value = payload.templateCode;
    await refresh();
  }

  const handleTableEvent = useEventHandle({
    add: addData,
    help: () => {
      helpVisible.value = true;
    },
    refresh: () => refresh(),
    search: fetchData,
  });

  onMounted(async () => {
    await registry.load();
    await refresh();
  });
</script>

<style scoped lang="less">
  .srt-filters {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 16px;
  }

  .srt-filters__kinds {
    max-width: 100%;
    overflow-x: auto;
  }

  .srt-filters__kind-select {
    width: 240px;
  }

  .srt-name {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    max-width: 100%;
    min-width: 0;
  }

  .srt-name--new {
    padding: 2px 6px;
    border-radius: var(--sp-border-radius-base);
    background: var(--sp-primary-soft);
  }

  .srt-name__text {
    overflow: hidden;
    color: var(--sp-color-text-primary);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .srt-lock {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    color: var(--sp-color-text-tertiary);
  }

  .srt-lock__icon {
    display: block;
  }

  .srt-lock__body {
    fill: currentcolor;
  }

  .srt-lock__shackle {
    fill: none;
    stroke: currentcolor;
  }

  .srt-code {
    display: inline-block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    vertical-align: middle;
    white-space: nowrap;
    color: var(--sp-color-text-secondary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
  }

  .srt-type {
    color: var(--sp-color-text-secondary);
  }

  .srt-link {
    padding: 0;
    color: var(--sp-color-text-brand);
    font-size: 12px;
    background: none;
    border: 0;
    cursor: pointer;

    &:hover {
      color: var(--sp-primary-5);
    }
  }

  .srt-muted {
    color: var(--sp-color-text-tertiary);
  }

  .srt-status {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .srt-status__hint {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }
</style>
