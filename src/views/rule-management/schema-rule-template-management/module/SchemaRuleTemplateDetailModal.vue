<template>
  <SpAModal
    :open="open"
    width="min(920px, 92vw)"
    :styles="{ body: { maxHeight: 'calc(100vh - 240px)', overflowY: 'auto' } }"
    :title="detailTitle"
    title-align="start"
    destroy-on-hidden
    cancel-text="关闭"
    ok-text="复制为新模板"
    @cancel="close"
    @ok="emit('copy', detail)"
  >
    <SpAlert v-if="detail?.builtin" type="info" show-icon title="内置模板不可修改、不可停用，可复制" />
    <SpATabs v-model:active-key="activeTab" class="srt-detail__tabs" :items="detailTabs">
      <template #contentRender="{ item }">
        <!-- 基本信息 -->
        <section v-if="item.key === 'basic'" class="srt-detail__block">
          <SpADescriptions :column="2" size="small" bordered>
            <SpADescriptionsItem label="模板名称">{{ detail?.templateName || '-' }}</SpADescriptionsItem>
            <SpADescriptionsItem label="模板编码">
              <SpCopyText :text="String(detail?.templateCode || '')" />
            </SpADescriptionsItem>
            <SpADescriptionsItem label="规约方">{{ detail?.vendorName || '通用' }}</SpADescriptionsItem>
            <SpADescriptionsItem label="骨架">{{ detail ? kindLabel(detail.schemaKind) : '-' }}</SpADescriptionsItem>
            <SpADescriptionsItem label="模板类型">{{ typeLabel }}</SpADescriptionsItem>
            <SpADescriptionsItem label="状态">
              <SpATag :color="detail?.status ? 'success' : 'default'">{{ detail?.status ? '启用' : '停用' }}</SpATag>
            </SpADescriptionsItem>
            <SpADescriptionsItem label="版本">v{{ detail?.version ?? 1 }}</SpADescriptionsItem>
            <SpADescriptionsItem label="内置">{{ detail?.builtin ? '是' : '否' }}</SpADescriptionsItem>
            <SpADescriptionsItem label="复制来源">{{ detail?.derivedFromCode || '-' }}</SpADescriptionsItem>
            <SpADescriptionsItem label="适用范围">{{ scopeText }}</SpADescriptionsItem>
            <SpADescriptionsItem label="备注">{{ detail?.remark || '-' }}</SpADescriptionsItem>
          </SpADescriptions>
        </section>

        <!-- 填写内容（第 2 步表单的只读版） -->
        <section v-else-if="item.key === 'content'" class="srt-detail__block">
          <SpAlert v-if="loadError" type="error" show-icon :title="loadError" />
          <p class="srt-detail__summary">{{ detail?.summary || '暂无说明' }}</p>
          <SkeletonSlotForm v-if="fields.length" :fields="fields" :config="config" readonly />
          <SpEmptyState v-else title="暂无填写内容" compact />
        </section>

        <!-- 生成内容 -->
        <section v-else-if="item.key === 'definition'" class="srt-detail__block">
          <div class="srt-detail__head">
            <span class="srt-detail__hint">只读内容，由模板类型和填写内容生成</span>
            <SpAButton size="small" variant="text" @click="pretty = !pretty">{{ pretty ? '原始' : '格式化' }}</SpAButton>
          </div>
          <pre v-if="definitionText" class="srt-detail__code">{{ definitionText }}</pre>
          <p v-else class="srt-detail__code srt-detail__code--empty">暂无生成内容</p>
        </section>

        <!-- 引用情况 -->
        <section v-else class="srt-detail__block srt-detail__block--refs">
          <div class="srt-refs__stat">
            <span class="srt-refs__stat-item"
              >源资源 <b class="srt-refs__stat-num">{{ refs.sources.length }}</b></span
            >
            <span class="srt-refs__stat-item"
              >目标资源 <b class="srt-refs__stat-num">{{ refs.targets.length }}</b></span
            >
            <span class="srt-refs__stat-item"
              >转换任务 <b class="srt-refs__stat-num">{{ refs.tasks.length }}</b></span
            >
            <SpAButton
              class="srt-refs__switch"
              size="small"
              color="primary"
              variant="solid"
              :disabled="!total"
              @click="switchVisible = true"
            >
              切换引用
            </SpAButton>
          </div>
          <SpAlert v-if="refsError" type="error" show-icon :title="refsError" />
          <div class="srt-refs__list">
            <template v-if="total">
              <section v-for="group in groups" :key="group.key" class="srt-refs__group">
                <div class="srt-refs__group-head">
                  <b class="srt-refs__group-title">{{ group.label }}</b>
                  <span class="srt-refs__group-count">{{ group.rows.length }} 个</span>
                </div>
                <table v-if="group.rows.length" class="srt-refs__table">
                  <thead>
                    <tr>
                      <th class="srt-refs__cell" scope="col">名称</th>
                      <th class="srt-refs__cell" scope="col">所属应用</th>
                      <th class="srt-refs__cell" scope="col">状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="row in group.rows" :key="row.id">
                      <td class="srt-refs__cell">{{ row.name || row.code || '-' }}</td>
                      <td class="srt-refs__cell">{{ row.appName || '-' }}</td>
                      <td class="srt-refs__cell">
                        <SpATag :color="row.status === false ? 'default' : 'success'">{{ row.status === false ? '停用' : '启用' }}</SpATag>
                      </td>
                    </tr>
                  </tbody>
                </table>
                <p v-else class="srt-refs__empty">暂无</p>
              </section>
            </template>
            <SpEmptyState v-else title="还没有资源或任务使用" compact />
          </div>
        </section>
      </template>
    </SpATabs>
    <SwitchReferenceModal v-model:open="switchVisible" :source="detail" @switched="onSwitched" />
  </SpAModal>
</template>

<script setup lang="ts">
  import { computed, ref, watch } from 'vue';
  import {
    references,
    type SchemaRuleTemplateInput,
    type SchemaRuleTemplateVO,
    type SlotConfig,
    type TemplateReference,
  } from '@/api/schema-rule-template';
  import { errorText, kindLabel, scopeLabel } from '../utils';
  import { useSkeletonRegistry } from './skeleton-registry';
  import SkeletonSlotForm from './SkeletonSlotForm.vue';
  import SwitchReferenceModal from './SwitchReferenceModal.vue';

  const props = defineProps<{ open: boolean; data?: SchemaRuleTemplateVO; tab?: string }>();
  const emit = defineEmits<{
    (event: 'update:open', value: boolean): void;
    (event: 'copy', value?: SchemaRuleTemplateVO): void;
    (event: 'switched'): void;
  }>();

  const registry = useSkeletonRegistry();
  const loadError = registry.loadError;
  const detail = ref<SchemaRuleTemplateVO>();
  const activeTab = ref('basic');
  const pretty = ref(true);
  const refs = ref<{ sources: TemplateReference[]; targets: TemplateReference[]; tasks: TemplateReference[] }>({
    sources: [],
    targets: [],
    tasks: [],
  });
  const refsError = ref('');
  const switchVisible = ref(false);

  const detailTabs = [
    { key: 'basic', label: '基本信息' },
    { key: 'content', label: '填写内容' },
    { key: 'definition', label: '生成内容' },
    { key: 'references', label: '引用情况' },
  ];

  const detailTitle = computed(() => `模板详情 · ${detail.value?.templateName || ''}`);
  const typeLabel = computed(() => (detail.value ? registry.labelOf(detail.value.schemaKind, detail.value.skeletonType) || '-' : '-'));
  const fields = computed(() => (detail.value ? registry.fieldsOf(detail.value.schemaKind, detail.value.skeletonType) : []));
  const scopeText = computed(() =>
    detail.value
      ? scopeLabel({
          applicableRoles: detail.value.applicableRoles || undefined,
          applicableRpcTypes: detail.value.applicableRpcTypes || undefined,
        } as SchemaRuleTemplateInput)
      : '-',
  );
  const config = computed<SlotConfig>(() => {
    const raw = detail.value?.skeletonConfig;
    if (!raw) return {};
    try {
      const parsed: unknown = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as SlotConfig) : {};
    } catch {
      return {};
    }
  });
  const definitionText = computed(() => {
    const raw = detail.value?.definition || '';
    if (!pretty.value) return raw;
    try {
      return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      return raw;
    }
  });
  const total = computed(() => refs.value.sources.length + refs.value.targets.length + refs.value.tasks.length);
  const groups = computed(() => [
    { key: 'sources', label: '源资源', rows: refs.value.sources },
    { key: 'targets', label: '目标资源', rows: refs.value.targets },
    { key: 'tasks', label: '转换任务', rows: refs.value.tasks },
  ]);

  async function loadReferences() {
    const code = detail.value?.templateCode;
    if (!code) return;
    refsError.value = '';
    try {
      const result = await references(code);
      refs.value = {
        sources: result?.sources || [],
        targets: result?.targets || [],
        tasks: result?.tasks || [],
      };
    } catch (error) {
      refsError.value = errorText(error);
    }
  }

  async function onSwitched() {
    await loadReferences();
    if (detail.value) detail.value = { ...detail.value, referenceCount: total.value };
    emit('switched');
  }

  function close() {
    emit('update:open', false);
  }

  watch(
    () => props.open,
    async (open) => {
      if (!open) return;
      // 浅拷贝：二次打开不残留上一次的引用（AGENTS.md EditModal/Detail 防坑约定）
      detail.value = props.data ? { ...props.data } : undefined;
      activeTab.value = props.tab || 'basic';
      pretty.value = true;
      switchVisible.value = false;
      refs.value = { sources: [], targets: [], tasks: [] };
      refsError.value = '';
      await registry.load();
      await loadReferences();
    },
    { immediate: true },
  );
</script>

<style scoped lang="less">
  .srt-detail__tabs {
    min-width: 0;
  }

  .srt-detail__block {
    min-width: 0;
  }

  .srt-detail__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 8px;
  }

  .srt-detail__hint {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .srt-detail__summary {
    margin: 0 0 12px;
    padding: 10px 12px;
    border-radius: var(--sp-border-radius-medium);
    background: var(--sp-color-fill-subtle);
    color: var(--sp-color-text-primary);
    font-size: 13px;
    line-height: 22px;
  }

  .srt-detail__code {
    margin: 0;
    padding: 10px 12px;
    max-height: 360px;
    overflow: auto;
    border-radius: var(--sp-border-radius-medium);
    background: var(--sp-color-fill-subtle);
    color: var(--sp-color-text-secondary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    line-height: 20px;
    white-space: pre;
  }

  .srt-detail__code--empty {
    color: var(--sp-color-text-tertiary);
  }

  .srt-detail__block--refs {
    display: flex;
    flex-direction: column;
    max-height: calc(100vh - 400px);
    min-height: 240px;
  }

  .srt-refs__list {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding-right: 4px;
  }

  .srt-refs__stat {
    display: flex;
    flex: 0 0 auto;
    flex-wrap: wrap;
    align-items: center;
    gap: 18px;
    margin-bottom: 12px;
    padding: 10px 14px;
    border-radius: var(--sp-border-radius-medium);
    background: var(--sp-color-fill-subtle);
    color: var(--sp-color-text-secondary);
    font-size: 13px;
  }

  .srt-refs__stat-num {
    color: var(--sp-color-text-brand);
  }

  .srt-refs__switch {
    margin-left: auto;
  }

  .srt-refs__group {
    margin-bottom: 16px;
  }

  .srt-refs__group-head {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 6px;
  }

  .srt-refs__group-title {
    color: var(--sp-color-text-primary);
    font-size: 13px;
  }

  .srt-refs__group-count {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .srt-refs__table {
    width: 100%;
    border-collapse: collapse;
  }

  .srt-refs__cell {
    padding: 6px 8px;
    border-bottom: 1px solid var(--sp-color-border-weak);
    color: var(--sp-color-text-secondary);
    font-size: 12px;
    line-height: 20px;
    text-align: left;
    vertical-align: top;
  }

  .srt-refs__empty {
    margin: 0;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }
</style>
