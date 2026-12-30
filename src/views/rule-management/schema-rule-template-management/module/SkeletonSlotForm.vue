<template>
  <SpAForm :model="config" layout="vertical">
    <SpARow :gutter="20">
      <SpACol v-for="field in fields" :key="field.name" :xs="24" :md="field.component === 'field-table' ? 24 : 12">
        <SpAFormItem
          :label="field.label"
          :required="field.required"
          :help="error(field) || undefined"
          :validate-status="error(field) ? 'error' : undefined"
        >
          <EnvelopeFieldTable
            v-if="field.component === 'field-table'"
            :field="field"
            :rows="(config[field.name] as EnvelopeField[]) || []"
            :readonly="readonly"
            @update:rows="set(field, $event)"
          />
          <SpASwitch
            v-else-if="field.component === 'switch'"
            :aria-label="field.label"
            :checked="config[field.name]"
            :disabled="readonly"
            @change="set(field, $event)"
          />
          <SpASelect
            v-else-if="field.options?.length || field.component === 'select' || field.component === 'tags'"
            :mode="field.component === 'tags' ? (field.options?.length ? 'multiple' : 'tags') : undefined"
            :value="config[field.name]"
            :options="field.options"
            :aria-label="field.label"
            :disabled="readonly"
            :placeholder="field.placeholder || (field.component === 'tags' ? '输入后按回车添加' : '请选择')"
            :allow-clear="!field.required"
            @change="set(field, $event)"
            @blur="touched.add(field.name)"
          />
          <SpAAutoComplete
            v-else-if="field.component === 'autocomplete'"
            :value="config[field.name]"
            :options="field.suggestions?.map((value) => ({ value }))"
            :disabled="readonly"
            :aria-label="field.label"
            :placeholder="field.placeholder || '可选择或输入字段名'"
            @update:value="set(field, $event)"
            @blur="touched.add(field.name)"
          />
          <SpAInput
            v-else
            :value="config[field.name]"
            :readonly="readonly"
            :aria-label="field.label"
            :placeholder="field.placeholder"
            @update:value="set(field, $event)"
            @blur="touched.add(field.name)"
          />
          <template v-if="field.help" #extra>{{ field.help }}</template>
        </SpAFormItem>
      </SpACol>
    </SpARow>
  </SpAForm>
</template>

<script setup lang="ts">
  import { reactive } from 'vue';
  import { SpAAutoComplete } from '@sparkzxl/ui-components';
  import type { EnvelopeField, SkeletonField, SlotConfig, SlotValue } from '@/api/schema-rule-template';
  import EnvelopeFieldTable from './EnvelopeFieldTable.vue';
  import { slotError } from '../utils';

  const props = defineProps<{ fields: SkeletonField[]; config: SlotConfig; readonly?: boolean; submitted?: boolean }>();
  const emit = defineEmits<{ 'update:config': [config: SlotConfig] }>();
  const touched = reactive(new Set<string>());
  function set(field: SkeletonField, value: SlotValue) {
    if (!props.readonly) emit('update:config', { ...props.config, [field.name]: value });
  }
  function error(field: SkeletonField) {
    if (props.readonly || (!props.submitted && !touched.has(field.name))) return '';
    return slotError(field, props.config[field.name]);
  }
</script>
