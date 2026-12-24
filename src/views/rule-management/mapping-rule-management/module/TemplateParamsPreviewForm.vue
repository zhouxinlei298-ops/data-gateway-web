<template>
  <div class="template-params-preview-form">
    <SpEmptyState v-if="params.length === 0" title="暂无模板参数" compact />
    <SpAForm v-else :model="previewModel" layout="vertical" size="small">
      <SpAFormItem v-for="param in params" :key="param.name" :label="getParamLabel(param)" :required="param.required">
        <SpASelect
          v-if="param.type === 'SOURCE_FIELD_PATHS'"
          :model-value="getArrayValue(param.name)"
          mode="multiple"
          allow-clear
          show-search
          :placeholder="getParamPlaceholder(param)"
          :options="sampleSourceFieldOptions"
          @update:value="updateArrayValue(param.name, $event)"
        />
        <SpASelect
          v-else-if="param.type === 'SOURCE_FIELD_PATH'"
          :model-value="getStringValue(param.name)"
          allow-clear
          show-search
          :placeholder="getParamPlaceholder(param)"
          :options="sampleSourceFieldOptions"
          @update:value="updateStringValue(param.name, $event)"
        />
        <SpAInputNumber
          v-else-if="param.type === 'NUMBER'"
          :model-value="getNumberValue(param.name)"
          :placeholder="getParamPlaceholder(param)"
          @update:value="updateNumberValue(param.name, $event)"
        />
        <SpASelect
          v-else-if="param.type === 'SELECT'"
          :model-value="getStringValue(param.name)"
          allow-clear
          :placeholder="getParamPlaceholder(param)"
          :options="param.options || []"
          @update:value="updateStringValue(param.name, $event)"
        />
        <SpASelect
          v-else-if="param.type === 'TEXT_ARRAY'"
          :model-value="getArrayValue(param.name)"
          mode="tags"
          :placeholder="getParamPlaceholder(param)"
          @update:value="updateArrayValue(param.name, $event)"
        />
        <SpATextarea
          v-else-if="param.type === 'EXPRESSION'"
          :model-value="getStringValue(param.name)"
          :auto-size="{ minRows: 3, maxRows: 5 }"
          :placeholder="getParamPlaceholder(param)"
          @update:value="updateStringValue(param.name, $event)"
        />
        <SpAInput
          v-else
          :model-value="getStringValue(param.name)"
          allow-clear
          :placeholder="getParamPlaceholder(param)"
          @update:value="updateStringValue(param.name, $event)"
        />
      </SpAFormItem>
    </SpAForm>
  </div>
</template>

<script setup lang="ts">
  import { computed, reactive, watch } from 'vue';
  import {
    getTemplateParamDisplayLabel,
    getTemplateParamDisplayPlaceholder,
    TemplateParam,
  } from '@/views/rule-management/mapping-rule-management/utils';

  const props = defineProps<{
    params: TemplateParam[];
  }>();

  const previewModel = reactive<Record<string, unknown>>({});
  const sampleSourceFieldOptions = [
    { label: '订单号 /orderNo', value: '/orderNo' },
    { label: '文件名称 /files/fileName', value: '/files/fileName' },
    { label: '文件地址 /files/fileUrl', value: '/files/fileUrl' },
  ];

  const paramSignature = computed(() =>
    props.params.map((param) => `${param.name}:${param.type}:${JSON.stringify(param.defaultValue ?? null)}`).join('|'),
  );

  function getParamLabel(param: TemplateParam) {
    return getTemplateParamDisplayLabel(param);
  }

  function getParamPlaceholder(param: TemplateParam) {
    return getTemplateParamDisplayPlaceholder(param);
  }

  function getDefaultPreviewValue(param: TemplateParam) {
    if (param.defaultValue !== undefined) {
      return param.defaultValue;
    }
    if (param.type === 'SOURCE_FIELD_PATHS' || param.type === 'TEXT_ARRAY') {
      return [];
    }
    return undefined;
  }

  function getStringValue(name: string) {
    const value = previewModel[name];
    return value === undefined || value === null ? '' : String(value);
  }

  function getNumberValue(name: string) {
    const value = previewModel[name];
    if (typeof value === 'number') {
      return value;
    }
    if (typeof value === 'string' && value !== '') {
      return Number(value);
    }
    return undefined;
  }

  function getArrayValue(name: string) {
    const value = previewModel[name];
    if (Array.isArray(value)) {
      return value.map((item) => String(item));
    }
    return value === undefined || value === null || value === '' ? [] : [String(value)];
  }

  function updateStringValue(name: string, value: unknown) {
    previewModel[name] = value === undefined || value === null ? '' : String(value);
  }

  function updateNumberValue(name: string, value: unknown) {
    previewModel[name] = typeof value === 'number' ? value : undefined;
  }

  function updateArrayValue(name: string, value: unknown) {
    previewModel[name] = Array.isArray(value) ? value.map((item) => String(item)) : [];
  }

  function resetPreviewModel() {
    Object.keys(previewModel).forEach((key) => {
      delete previewModel[key];
    });
    props.params.forEach((param) => {
      if (param.name) {
        previewModel[param.name] = getDefaultPreviewValue(param);
      }
    });
  }

  watch(paramSignature, resetPreviewModel, { immediate: true });
</script>

<style scoped lang="less">
  .template-params-preview-form {
    min-width: 0;
  }
</style>
