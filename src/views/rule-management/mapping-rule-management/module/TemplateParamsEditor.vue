<template>
  <div class="template-params-editor">
    <div v-if="definitionMode && !schemaLocked" class="template-params-editor__toolbar">
      <SpAButton size="small" color="default" variant="outlined" @click="addParam">新增参数</SpAButton>
    </div>
    <SpATable
      :columns="templateParamColumns"
      :data-source="modelValue"
      :pagination="false"
      :scroll="{ x: 1350 }"
      size="small"
      row-key="name"
    >
      <template #headerCell="{ column, text }">
        <span class="template-params-editor__header">
          {{ text }}
          <SpATooltip v-if="columnTooltips?.[column.dataIndex]" :title="columnTooltips[column.dataIndex]" placement="top">
            <SpIcon name="QuestionCircleOutlined" class="template-params-editor__header-help" />
          </SpATooltip>
        </span>
      </template>
      <template #bodyCell="{ column, record, index }">
        <template v-if="column.dataIndex === 'name'">
          <SpAInput
            v-if="definitionMode && !schemaLocked"
            :value="record.name"
            placeholder="参数名"
            @update:value="updateParam(index, 'name', $event)"
          />
          <SpATypographyText v-else>{{ record.name }}</SpATypographyText>
        </template>
        <template v-else-if="column.dataIndex === 'label'">
          <SpAInput :value="record.label" @update:value="updateParam(index, 'label', $event)" />
        </template>
        <template v-else-if="column.dataIndex === 'type'">
          <SpASelect
            v-if="definitionMode && !schemaLocked"
            :value="record.type"
            placeholder="请选择类型"
            :options="TEMPLATE_PARAM_TYPE_OPTIONS"
            @update:value="updateParam(index, 'type', $event)"
          />
          <SpATypographyText v-else>{{ getTemplateParamTypeLabel(record.type) }}</SpATypographyText>
        </template>
        <template v-else-if="column.dataIndex === 'required'">
          <SpASwitch :checked="record.required" @update:checked="updateParam(index, 'required', $event)" />
        </template>
        <template v-else-if="column.dataIndex === 'placeholder'">
          <SpAInput :value="record.placeholder" @update:value="updateParam(index, 'placeholder', $event)" />
        </template>
        <template v-else-if="column.dataIndex === 'defaultValue'">
          <SpAInput :value="formatDefaultValue(record.defaultValue)" @update:value="updateDefaultValue(index, $event)" />
        </template>
        <template v-else-if="column.dataIndex === 'options'">
          <SpATextarea
            :value="formatOptions(record.options)"
            :disabled="record.type !== 'SELECT'"
            :auto-size="{ minRows: 1, maxRows: 3 }"
            placeholder='[{"label":"四舍五入","value":"HALF_UP"}]'
            @update:value="updateOptions(index, $event)"
          />
        </template>
        <template v-else-if="column.dataIndex === 'defaultStrategy'">
          <SpASelect
            v-if="supportsDefaultStrategy(record as TemplateParam)"
            :value="record.defaultStrategy || ''"
            allow-clear
            :options="DEFAULT_STRATEGY_OPTIONS"
            @update:value="updateParam(index, 'defaultStrategy', $event)"
          />
          <SpATypographyText v-else>-</SpATypographyText>
        </template>
      </template>
    </SpATable>
  </div>
</template>

<script setup lang="ts">
  import { watch } from 'vue';
  import { DEFAULT_STRATEGY_OPTIONS, TEMPLATE_PARAM_TYPE_OPTIONS, TemplateParam } from '../utils';

  const props = defineProps<{
    modelValue: TemplateParam[];
    definitionMode?: boolean;
    schemaLocked?: boolean;
    /** 列级表头提示（dataIndex -> tooltip 文案）；不传时表头与原版一致，不影响既有使用方 */
    columnTooltips?: Record<string, string>;
  }>();

  const emit = defineEmits<{
    (event: 'update:modelValue', value: TemplateParam[]): void;
  }>();

  const templateParamColumns = [
    { title: '参数名', dataIndex: 'name', width: 160 },
    { title: '标签', dataIndex: 'label', width: 160 },
    { title: '类型', dataIndex: 'type', width: 180 },
    { title: '必填', dataIndex: 'required', width: 90, align: 'center' as const },
    { title: '占位提示', dataIndex: 'placeholder', width: 180 },
    { title: '默认值', dataIndex: 'defaultValue', width: 160 },
    { title: '选项 JSON', dataIndex: 'options', width: 260 },
    { title: '默认策略', dataIndex: 'defaultStrategy', width: 160 },
  ];

  function updateParam(index: number, key: keyof TemplateParam, value: unknown) {
    const next = props.modelValue.map((item, currentIndex) => {
      if (currentIndex !== index) {
        return item;
      }
      return {
        ...item,
        [key]: normalizeParamValue(key, value),
      };
    });
    emit('update:modelValue', next);
  }

  function normalizeParamValue(key: keyof TemplateParam, value: unknown) {
    if (key === 'defaultStrategy') {
      return value === 'CURRENT_SOURCE_FIELD' ? 'CURRENT_SOURCE_FIELD' : '';
    }
    return value;
  }

  function addParam() {
    emit('update:modelValue', [
      ...props.modelValue,
      {
        name: '',
        label: '',
        type: 'TEXT',
        required: true,
        defaultStrategy: '',
        placeholder: '',
        defaultValue: '',
        options: [],
      },
    ]);
  }

  function getTemplateParamTypeLabel(type: TemplateParam['type']) {
    return TEMPLATE_PARAM_TYPE_OPTIONS.find((item) => item.value === type)?.label || type || '';
  }

  function supportsDefaultStrategy(param: TemplateParam) {
    return param.type === 'SOURCE_FIELD_PATH';
  }

  function formatDefaultValue(value: TemplateParam['defaultValue']) {
    if (Array.isArray(value)) {
      return value.join(',');
    }
    return value === undefined || value === null ? '' : String(value);
  }

  function updateDefaultValue(index: number, value: string) {
    updateParam(index, 'defaultValue', value);
  }

  function formatOptions(options: TemplateParam['options']) {
    if (!options || options.length === 0) {
      return '';
    }
    return JSON.stringify(options);
  }

  function updateOptions(index: number, value: string) {
    if (!value) {
      updateParam(index, 'options', []);
      return;
    }

    try {
      const parsed = JSON.parse(value);
      updateParam(index, 'options', Array.isArray(parsed) ? parsed : []);
    } catch {
      updateParam(index, 'options', []);
    }
  }

  watch(
    () => props.modelValue,
    (params) => {
      const next: TemplateParam[] = params.map((item) =>
        supportsDefaultStrategy(item) ? item : { ...item, defaultStrategy: '' as const },
      );
      const changed = next.some((item, index) => item.defaultStrategy !== params[index]?.defaultStrategy);
      if (changed) {
        emit('update:modelValue', next);
      }
    },
    { immediate: true, deep: true },
  );
</script>

<style scoped lang="less">
  .template-params-editor {
    width: 100%;

    &__header {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    &__header-help {
      color: var(--sp-color-text-tertiary);
      cursor: help;
      font-size: 12px;
    }

    &__toolbar {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 8px;
    }
  }
</style>
