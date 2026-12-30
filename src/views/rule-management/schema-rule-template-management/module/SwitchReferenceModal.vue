<template>
  <SpAModal :open="open" width="min(640px, 92vw)" title="切换引用" title-align="start" destroy-on-hidden @cancel="close">
    <p class="srt-switch__lead">把引用「{{ source?.templateName }}」的资源与任务，改为引用另一个模板。</p>
    <SpAForm layout="vertical">
      <SpAFormItem label="目标模板" required help="只列同一骨架、启用中的模板，不含自己">
        <SpASelect
          v-model:value="targetCode"
          :options="candidateOptions"
          :loading="loadingCandidates"
          placeholder="请选择目标模板"
          @change="loadPreview"
        />
      </SpAFormItem>
    </SpAForm>
    <div v-if="result" class="srt-switch__impact">
      <p class="srt-switch__impact-line">
        将影响 <b class="srt-switch__num">{{ impact.resources }} 个资源</b>（源资源 {{ impact.sources }}、目标资源
        {{ impact.targets }}）、<b class="srt-switch__num">{{ impact.tasks }} 个任务</b>
      </p>
      <SpAlert
        :type="result.sameDefinition ? 'info' : 'warning'"
        show-icon
        :title="result.sameDefinition ? '定义相同，切换不改变行为' : '定义不同：切换后这些资源与任务的解析方式将改变'"
      />
      <div class="srt-switch__cmp srt-switch__cmp--now">
        <span class="srt-switch__cmp-label">现在</span>
        <span class="srt-switch__cmp-text">{{ result.sourceSummary || '暂无说明' }}</span>
      </div>
      <div class="srt-switch__cmp srt-switch__cmp--next">
        <span class="srt-switch__cmp-label">切换后</span>
        <span class="srt-switch__cmp-text">{{ result.targetSummary || '暂无说明' }}</span>
      </div>
      <div v-if="hasReferences" class="srt-switch__refs">
        <div v-for="group in referenceGroups" :key="group.key" class="srt-switch__ref-group">
          <b class="srt-switch__ref-title">{{ group.label }}（{{ group.rows.length }}）</b>
          <div class="srt-switch__ref-list">
            <table v-if="group.rows.length" class="srt-switch__ref-table">
              <thead>
                <tr>
                  <th scope="col">名称</th>
                  <th scope="col">所属应用</th>
                  <th scope="col">状态</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in group.rows" :key="row.id">
                  <td>{{ row.name || row.code || '-' }}</td>
                  <td>{{ row.appName || '-' }}</td>
                  <td>{{ row.status === false ? '停用' : '启用' }}</td>
                </tr>
              </tbody>
            </table>
            <p v-else class="srt-switch__ref-empty">暂无</p>
          </div>
        </div>
      </div>
      <SpACheckbox v-if="!result.sameDefinition" v-model:checked="confirmed">我已确认以上影响</SpACheckbox>
    </div>
    <SpAlert v-if="previewError" type="error" show-icon :title="previewError" />
    <template #footer>
      <SpASpace size="small">
        <SpAButton @click="close">取消</SpAButton>
        <SpAButton color="primary" variant="solid" :disabled="!canConfirm" :loading="submitting || previewLoading" @click="confirmSwitch">
          确认切换
        </SpAButton>
      </SpASpace>
    </template>
  </SpAModal>
</template>

<script setup lang="ts">
  import { computed, ref, watch } from 'vue';
  import { message } from 'antdv-next';
  import { list, previewSwitch, switchReferences, type SchemaRuleTemplateVO, type SwitchPreview } from '@/api/schema-rule-template';
  import { errorText, switchTargets } from '../utils';

  const props = defineProps<{ open: boolean; source?: SchemaRuleTemplateVO }>();
  const emit = defineEmits<{
    (event: 'update:open', value: boolean): void;
    (event: 'switched'): void;
  }>();

  const candidates = ref<SchemaRuleTemplateVO[]>([]);
  const targetCode = ref('');
  const loadingCandidates = ref(false);
  const previewLoading = ref(false);
  const previewError = ref('');
  const result = ref<SwitchPreview>();
  const confirmed = ref(false);
  const submitting = ref(false);

  const candidateOptions = computed(() =>
    candidates.value.map((row) => ({
      label: `${row.templateName}${row.vendorName ? `（${row.vendorName}）` : ''}`,
      value: row.templateCode,
    })),
  );
  const impact = computed(() => {
    const data = result.value?.references;
    const sources = data?.sources?.length || 0;
    const targets = data?.targets?.length || 0;
    return { sources, targets, resources: sources + targets, tasks: data?.tasks?.length || 0 };
  });
  const referenceGroups = computed(() => {
    const data = result.value?.references;
    return [
      { key: 'sources', label: '源资源', rows: data?.sources ?? [] },
      { key: 'targets', label: '目标资源', rows: data?.targets ?? [] },
      { key: 'tasks', label: '转换任务', rows: data?.tasks ?? [] },
    ];
  });
  const hasReferences = computed(() => referenceGroups.value.some((group) => group.rows.length > 0));
  // 定义相同时不需要勾选确认；定义不同必须先勾选。
  const canConfirm = computed(() => Boolean(targetCode.value && result.value && (result.value.sameDefinition || confirmed.value)));

  async function loadCandidates() {
    const source = props.source;
    if (!source) return;
    loadingCandidates.value = true;
    try {
      const rows = await list({ schemaKind: source.schemaKind, status: true });
      candidates.value = switchTargets(source, Array.isArray(rows) ? rows : []);
    } catch (error) {
      candidates.value = [];
      previewError.value = errorText(error);
    } finally {
      loadingCandidates.value = false;
    }
  }

  async function loadPreview() {
    const source = props.source;
    confirmed.value = false;
    previewError.value = '';
    result.value = undefined;
    if (!source || !targetCode.value) return;
    previewLoading.value = true;
    try {
      result.value = await previewSwitch({
        sourceTemplateCode: source.templateCode,
        targetTemplateCode: targetCode.value,
      });
    } catch (error) {
      previewError.value = errorText(error);
    } finally {
      previewLoading.value = false;
    }
  }

  async function confirmSwitch() {
    const source = props.source;
    if (!source || !targetCode.value || submitting.value) return;
    submitting.value = true;
    try {
      const ok = await switchReferences({
        sourceTemplateCode: source.templateCode,
        targetTemplateCode: targetCode.value,
      });
      if (ok === false) throw new Error('切换失败，请重试');
      message.success('引用已切换');
      emit('switched');
      emit('update:open', false);
    } catch (error) {
      previewError.value = errorText(error);
    } finally {
      submitting.value = false;
    }
  }

  function close() {
    emit('update:open', false);
  }

  watch(
    () => props.open,
    async (open) => {
      if (!open) return;
      targetCode.value = '';
      result.value = undefined;
      confirmed.value = false;
      previewError.value = '';
      candidates.value = [];
      await loadCandidates();
    },
    { immediate: true },
  );
</script>

<style scoped lang="less">
  .srt-switch__lead {
    margin: 0 0 14px;
    color: var(--sp-color-text-secondary);
    font-size: 13px;
    line-height: 20px;
  }

  .srt-switch__impact {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 12px;
    padding: 12px 14px;
    border: 1px solid var(--sp-color-border-weak);
    border-radius: var(--sp-border-radius-medium);
  }

  .srt-switch__impact-line {
    margin: 0;
    color: var(--sp-color-text-primary);
    font-size: 13px;
    line-height: 20px;
  }

  .srt-switch__num {
    color: var(--sp-color-text-brand);
  }

  .srt-switch__cmp {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 8px 12px;
    border: 1px solid var(--sp-color-border-weak);
    border-radius: var(--sp-border-radius-medium);
  }

  .srt-switch__cmp--now {
    background: var(--sp-color-fill-subtle);
  }

  .srt-switch__cmp--next {
    background: var(--sp-primary-soft);
    border-color: var(--sp-primary-3);
  }

  .srt-switch__cmp-label {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .srt-switch__cmp-text {
    color: var(--sp-color-text-primary);
    font-size: 13px;
    line-height: 20px;
  }

  .srt-switch__refs {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .srt-switch__ref-title {
    color: var(--sp-color-text-primary);
    font-size: 12px;
    line-height: 18px;
  }

  .srt-switch__ref-list {
    max-height: 160px;
    overflow: auto;
    border: 1px solid var(--sp-color-border-weak);
    border-radius: var(--sp-border-radius-medium);
  }

  .srt-switch__ref-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
  }

  .srt-switch__ref-table th,
  .srt-switch__ref-table td {
    padding: 4px 10px;
    text-align: left;
    border-bottom: 1px solid var(--sp-color-border-weak);
    color: var(--sp-color-text-secondary);
    line-height: 18px;
  }

  .srt-switch__ref-table th {
    position: sticky;
    top: 0;
    background: var(--sp-color-fill-subtle);
    color: var(--sp-color-text-tertiary);
    font-weight: 500;
  }

  .srt-switch__ref-empty {
    margin: 0;
    padding: 6px 10px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }
</style>
