<template>
  <div class="field-mapping-panel">
    <div v-if="transformEnabled" class="field-mapping-toolbar">
      <SpASpace>
        <SpAInput
          v-model:value="targetFieldKeyword"
          class="field-mapping-search"
          allow-clear
          placeholder="请输入目标字段编码"
          @press-enter="searchTargetField"
        />
        <SpAButton variant="outlined" @click="searchTargetField">
          <template #icon>
            <SpIcon name="SearchOutlined" />
          </template>
          查询
        </SpAButton>
        <SpAButton variant="outlined" @click="resetTargetField">
          <template #icon>
            <SpIcon name="ReloadOutlined" />
          </template>
          重置
        </SpAButton>
      </SpASpace>
      <SpAButton color="primary" variant="solid" :disabled="!mappingModeReady" @click="openCreateModal">新增映射</SpAButton>
    </div>
    <!-- 表体最大高度（scroll.y 即 max-height，行少时随内容自适应收缩）：行多时表体内部滚动，保证所有映射行可达；请求/响应映射共用本组件 -->
    <SpTable
      v-if="transformEnabled"
      :scrollbar="true"
      :data="filteredMappingList"
      :loading="fieldLoading"
      :pagination="false"
      :config="spTableConfig"
      :scroll="{ y: 'calc(85vh - 350px)' } as unknown as Record<string, number>"
      @event="handleEvent"
    >
      <template #fieldMapping="{ record }">
        <div class="field-mapping-detail">
          <SpATooltip :title="buildMappingText(record.sourceFieldCode, record.targetFieldCode)" placement="topLeft">
            <span class="field-mapping-text">
              <span class="field-mapping-value">{{ formatMappingText(record.sourceFieldCode) }}</span>
              <SpIcon name="ArrowRightOutlined" class="field-mapping-arrow" />
              <span class="field-mapping-value">{{ formatMappingText(record.targetFieldCode) }}</span>
            </span>
          </SpATooltip>
          <SpATooltip :title="buildMappingText(record.sourceFieldName, record.targetFieldName)" placement="topLeft">
            <span class="field-mapping-text field-mapping-name">
              <span class="field-mapping-value">{{ formatMappingText(record.sourceFieldName) }}</span>
              <SpIcon name="ArrowRightOutlined" class="field-mapping-arrow" />
              <span class="field-mapping-value">{{ formatMappingText(record.targetFieldName) }}</span>
            </span>
          </SpATooltip>
        </div>
      </template>
    </SpTable>
    <SpAEmpty v-else class="field-mapping-disabled" :description="disabledMessage" />

    <FieldMappingEditModal
      v-model:open="editModalVisible"
      :mapping-type="mappingType"
      :model-value="editingRow"
      :source-fields="sourceFieldList"
      :target-fields="targetFieldList"
      :value-mapping-options="valueMappingOptions"
      :default-rules="defaultRules"
      :condition-rules="conditionRules"
      :compose-rules="composeRules"
      :type-conversion-rules="typeConversionRules"
      :mapping-mode-options="mappingModeOptions"
      @save="handleSaveMapping"
    />
  </div>
</template>

<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';
  import { getById as getRequestFieldById, list as listRequestFields } from '@/api/api-request-field';
  import { getById as getResponseFieldById, list as listResponseFields } from '@/api/api-response-field';
  import { filterList as filterApiList } from '@/api/api';
  import { list as valueMappingListApi } from '@/api/value-mapping';
  import { list as mappingRuleListApi, MappingRuleVO } from '@/api/mapping-rule';
  import { listMappingModes, MappingModeVO } from '@/api/mapping-rule-template';
  import { message } from 'antdv-next';
  import type { TableRecord } from '@/types';
  import { useEventHandle } from '@sparkzxl/ui-components';
  import FieldMappingEditModal from './FieldMappingEditModal.vue';
  import {
    FieldMappingRow,
    FieldOption,
    MappingModeOption,
    normalizeFieldMapping,
    setMappingModeOptionsFromServer,
    ValueMappingOption,
  } from './fieldMappingUtils';

  const props = defineProps({
    mappingType: {
      type: String as PropType<'request' | 'response'>,
      required: true,
    },
    formModel: {
      type: Object as () => {
        requestTransform: boolean;
        requestFieldMappingList: FieldMappingRow[];
        responseTransform: boolean;
        responseFieldMappingList: FieldMappingRow[];
      },
      required: true,
    },
    sourceModelCode: {
      type: String,
      default: '',
    },
    targetModelCode: {
      type: String,
      default: '',
    },
    sourceAppId: {
      type: String,
      default: '',
    },
    targetAppId: {
      type: String,
      default: '',
    },
    tableConfig: {
      type: Object,
      required: true,
    },
  });

  const spTableConfig = computed(() => props.tableConfig as TableRecord);

  const emit = defineEmits<{
    (event: 'addMapping', data: FieldMappingRow): void;
    (event: 'deleteMapping', row: FieldMappingRow): void;
  }>();

  const transformEnabled = computed(() => {
    return props.mappingType === 'request' ? props.formModel.requestTransform : props.formModel.responseTransform;
  });

  const mappingList = computed(() => {
    return props.mappingType === 'request' ? props.formModel.requestFieldMappingList : props.formModel.responseFieldMappingList;
  });

  const normalizedMappingList = computed(() => {
    return (mappingList.value || []).map((item) => normalizeFieldMapping(item, sourceFieldList.value, targetFieldList.value));
  });

  const disabledMessage = computed(() => {
    return props.mappingType === 'request'
      ? '请求转换开关未开启，不需要配置请求参数字段映射'
      : '响应转换开关未开启，不需要配置响应参数字段映射';
  });

  const getByIdApi = computed(() => {
    return props.mappingType === 'request' ? getRequestFieldById : getResponseFieldById;
  });

  const listApi = computed(() => {
    return props.mappingType === 'request' ? listRequestFields : listResponseFields;
  });

  const sourceFieldList = ref<FieldOption[]>([]);
  const targetFieldList = ref<FieldOption[]>([]);
  const valueMappingOptions = ref<ValueMappingOption[]>([]);
  const defaultRules = ref<MappingRuleVO[]>([]);
  const conditionRules = ref<MappingRuleVO[]>([]);
  const composeRules = ref<MappingRuleVO[]>([]);
  const typeConversionRules = ref<MappingRuleVO[]>([]);
  const mappingModeOptions = ref<MappingModeOption[]>([]);
  const editModalVisible = ref(false);
  const rulesLoaded = ref(false);
  const editingRow = ref<FieldMappingRow | null>(null);
  const sourceLoading = ref(false);
  const targetLoading = ref(false);
  const fieldLoading = computed(() => sourceLoading.value || targetLoading.value);
  const mappingModeReady = computed(() => mappingModeOptions.value.length > 0);

  const targetFieldKeyword = ref('');
  const appliedTargetFieldKeyword = ref('');

  const filteredMappingList = computed(() => {
    const keyword = appliedTargetFieldKeyword.value.trim().toLowerCase();
    if (!keyword) {
      return normalizedMappingList.value;
    }
    return normalizedMappingList.value.filter((item) => (item.targetFieldCode || '').toLowerCase().includes(keyword));
  });

  function searchTargetField() {
    appliedTargetFieldKeyword.value = targetFieldKeyword.value;
  }

  function resetTargetField() {
    targetFieldKeyword.value = '';
    appliedTargetFieldKeyword.value = '';
  }

  function formatMappingText(value?: unknown) {
    const text = value == null ? '' : String(value).trim();
    return text || '无';
  }

  function buildMappingText(source?: unknown, target?: unknown) {
    return `${formatMappingText(source)} -> ${formatMappingText(target)}`;
  }

  const setSourceFieldDataSource = async (appId: string, modelCode: string) => {
    if (!transformEnabled.value) {
      return;
    }
    sourceFieldList.value = await loadFieldOptions(appId, modelCode, 'SOURCE', sourceLoading);
  };

  const setTargetFieldDataSource = async (appId: string, modelCode: string) => {
    if (!transformEnabled.value) {
      return;
    }
    targetFieldList.value = await loadFieldOptions(appId, modelCode, 'TARGET', targetLoading);
  };

  async function loadFieldOptions(appId: string, modelCode: string, apiRole: 'SOURCE' | 'TARGET', loadingRef: { value: boolean }) {
    if (!appId || !modelCode) {
      return [];
    }

    try {
      loadingRef.value = true;
      const apiList = await filterApiList({ appId, modelCode, apiRole, status: true });
      const result = Array.isArray(apiList) ? apiList[0] : undefined;
      if (!result) {
        return [];
      }

      const response = await listApi.value({ apiId: result.id, status: true });
      return normalizeListResponse(response);
    } catch (error) {
      console.warn('[FieldMappingConfig] loadFieldOptions failed', error);
      return [];
    } finally {
      loadingRef.value = false;
    }
  }

  function normalizeListResponse<T = FieldOption>(response: any): T[] {
    if (Array.isArray(response)) {
      return response;
    }
    if (Array.isArray(response?.records)) {
      return response.records;
    }
    if (Array.isArray(response?.data)) {
      return response.data;
    }
    return [];
  }

  async function loadValueMappingOptions() {
    const response = await valueMappingListApi({ status: true });
    valueMappingOptions.value = normalizeListResponse<ValueMappingOption>(response);
  }

  async function loadMappingRules() {
    const [defaultList, conditionList, composeList, typeConversionList] = await Promise.all([
      mappingRuleListApi({ ruleType: 'DEFAULT', status: true }),
      mappingRuleListApi({ ruleType: 'CONDITION', status: true }),
      mappingRuleListApi({ ruleType: 'COMPOSE', status: true }),
      mappingRuleListApi({ ruleType: 'TYPE_CONVERSION', status: true }),
    ]);

    defaultRules.value = normalizeListResponse<MappingRuleVO>(defaultList);
    conditionRules.value = normalizeListResponse<MappingRuleVO>(conditionList);
    composeRules.value = normalizeListResponse<MappingRuleVO>(composeList);
    typeConversionRules.value = normalizeListResponse<MappingRuleVO>(typeConversionList);
  }

  async function loadMappingModes() {
    try {
      const response = await listMappingModes();
      mappingModeOptions.value = setMappingModeOptionsFromServer(normalizeListResponse<MappingModeVO>(response));
      if (!mappingModeOptions.value.length) {
        message.error('映射模式配置为空，无法配置字段映射');
      }
    } catch {
      mappingModeOptions.value = setMappingModeOptionsFromServer([]);
      message.error('映射模式配置加载失败，无法配置字段映射');
    }
  }

  function openCreateModal() {
    if (!mappingModeReady.value) {
      message.warning('映射模式配置未加载，无法新增字段映射');
      return;
    }
    editingRow.value = null;
    editModalVisible.value = true;
  }

  function openEditModal(row: FieldMappingRow) {
    if (!mappingModeReady.value) {
      message.warning('映射模式配置未加载，无法编辑字段映射');
      return;
    }
    editingRow.value = { ...row };
    editModalVisible.value = true;
  }

  async function hydrateFieldNames(row: FieldMappingRow) {
    if (!row.sourceFieldId && !row.targetFieldId) {
      return row;
    }

    const getById = getByIdApi.value;
    const [sourceField, targetField] = await Promise.all([
      row.sourceFieldId ? getById({ id: row.sourceFieldId }) : Promise.resolve(undefined),
      row.targetFieldId ? getById({ id: row.targetFieldId }) : Promise.resolve(undefined),
    ]);

    return normalizeFieldMapping(
      {
        ...row,
        sourceFieldCode: row.sourceFieldCode || sourceField?.fieldCode,
        sourceFieldName: row.sourceFieldName || sourceField?.fieldName,
        targetFieldCode: row.targetFieldCode || targetField?.fieldCode,
        targetFieldName: row.targetFieldName || targetField?.fieldName,
      },
      sourceFieldList.value,
      targetFieldList.value,
    );
  }

  async function handleSaveMapping(row: FieldMappingRow) {
    const normalized = await hydrateFieldNames(row);
    emit('addMapping', normalized);
  }

  function handleDeleteMapping(row: FieldMappingRow) {
    emit('deleteMapping', row);
  }

  const handleEvent = useEventHandle({
    add: openCreateModal,
    edit: openEditModal,
    delete: handleDeleteMapping,
  });

  watch(
    () => [props.sourceAppId, props.sourceModelCode],
    ([appId, modelCode]) => {
      setSourceFieldDataSource(appId, modelCode);
    },
  );

  watch(
    () => [props.targetAppId, props.targetModelCode],
    ([appId, modelCode]) => {
      setTargetFieldDataSource(appId, modelCode);
    },
  );

  watch(
    transformEnabled,
    (enabled) => {
      if (!enabled) {
        return;
      }
      ensureRulesLoaded();
      setSourceFieldDataSource(props.sourceAppId, props.sourceModelCode);
      setTargetFieldDataSource(props.targetAppId, props.targetModelCode);
    },
    { immediate: true },
  );

  async function ensureRulesLoaded() {
    if (rulesLoaded.value) {
      return;
    }
    rulesLoaded.value = true;
    await Promise.all([loadMappingModes(), loadValueMappingOptions(), loadMappingRules()]);
  }
</script>

<style scoped lang="less">
  .field-mapping-panel {
    min-width: 0;
    color: var(--sp-color-text-primary);
  }

  .field-mapping-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }

  .field-mapping-search {
    width: min(240px, 100%);
  }

  .field-mapping-detail {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .field-mapping-text {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    color: var(--sp-color-text-primary);
    vertical-align: middle;
  }

  .field-mapping-name {
    color: var(--sp-color-text-secondary);
  }

  .field-mapping-disabled {
    margin: 24px 0;
  }

  .field-mapping-value {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .field-mapping-arrow {
    flex: 0 0 auto;
    margin: 0 6px;
    color: var(--sp-color-text-tertiary);
  }
</style>
