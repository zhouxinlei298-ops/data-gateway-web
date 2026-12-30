<template>
  <SpAlert v-if="error" type="warning" :title="error" show-icon />
  <div class="fields-scroll">
    <table class="fields">
      <thead
        ><tr>
          <th v-for="column in field.columns" :key="column.name" scope="col" class="cell">{{ column.label }}</th>
          <th v-if="!readonly" scope="col" class="cell">操作</th>
        </tr></thead
      >
      <tbody>
        <tr v-for="{ row, siblings, index, nested, key } in entries" :key="key" :class="{ nested }">
          <td v-for="column in field.columns" :key="column.name" class="cell" :class="column.name">
            <template v-if="column.name === 'name'">
              <SpASelect
                v-if="row.source === 'request_param'"
                v-model:value="row.name"
                :disabled="readonly"
                :aria-label="column.label"
                :options="requestOptions"
                placeholder="请选择参数"
              />
              <SpAAutoComplete
                v-else
                v-model:value="row.name"
                :disabled="readonly"
                :aria-label="column.label"
                :placeholder="row.source === 'environment_variable' ? '环境变量键名' : column.placeholder"
                :options="column.suggestions?.map((value) => ({ value }))"
              />
            </template>
            <SpASelect
              v-else-if="column.name === 'type'"
              :value="row.type"
              :disabled="readonly || !!row.children?.length"
              :aria-label="column.label"
              :options="formats(column, nested)"
              @change="changeType(row, $event)"
            />
            <template v-else-if="column.name === 'source'">
              <span v-if="row.type === 'OBJECT'">由子字段组成</span>
              <SpASelect
                v-else
                :value="row.source"
                :options="column.options"
                :aria-label="column.label"
                :disabled="readonly"
                placeholder="请选择来源"
                @change="changeSource(row, $event)"
              />
            </template>
            <SpACheckbox
              v-else-if="column.name === 'required'"
              v-model:checked="row.required"
              :aria-label="column.label"
              :disabled="readonly"
            />
          </td>
          <td v-if="!readonly" class="cell actions">
            <SpAButton size="small" variant="text" aria-label="上移字段" :disabled="index === 0" @click="move(siblings, index, -1)"
              ><SpIcon name="ArrowUpOutlined"
            /></SpAButton>
            <SpAButton
              size="small"
              variant="text"
              aria-label="下移字段"
              :disabled="index === siblings.length - 1"
              @click="move(siblings, index, 1)"
              ><SpIcon name="ArrowDownOutlined"
            /></SpAButton>
            <SpAButton v-if="row.type === 'OBJECT'" size="small" variant="text" @click="addChild(row)">添加子字段</SpAButton>
            <SpAButton size="small" variant="text" color="danger" aria-label="删除字段" @click="siblings.splice(index, 1)"
              ><SpIcon name="DeleteOutlined"
            /></SpAButton>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
  <SpAButton v-if="!readonly" size="small" @click="addRow()"><SpIcon name="PlusOutlined" />添加字段</SpAButton>
  <SpATag v-if="!error" color="success">已包含 1 个来自「映射后的业务数据」的字段</SpATag>
</template>

<script setup lang="ts">
  import { computed } from 'vue';
  import { SpAAutoComplete } from '@sparkzxl/ui-components';
  import type { EnvelopeField, SkeletonField } from '@/api/schema-rule-template';
  import { defaultConfig, envelopeError } from '../utils';

  const props = defineProps<{ field: SkeletonField; rows: EnvelopeField[]; readonly?: boolean }>();
  const emit = defineEmits<{ (e: 'update:rows', rows: EnvelopeField[]): void }>();
  const error = computed(() => envelopeError(props.field, props.rows));
  const requestOptions = computed(() => props.field.requestParamNames?.map((value) => ({ label: value, value })));
  const keys = new WeakMap<EnvelopeField, number>();
  let sequence = 0;

  // 排序时让焦点跟随原行，临时行号不写进模板。
  function entry(siblings: EnvelopeField[], index: number, nested: boolean) {
    const row = siblings[index];
    if (!keys.has(row)) keys.set(row, ++sequence);
    return { row, siblings, index, nested, key: keys.get(row) };
  }
  const entries = computed(() =>
    props.rows.flatMap((row, index) => [
      entry(props.rows, index, false),
      ...(row.children || []).map((_, i, children) => entry(children, i, true)),
    ]),
  );

  function formats(column: SkeletonField, nested: boolean) {
    return column.options?.filter((item) => !nested || item.value !== 'OBJECT');
  }
  function newRow(): EnvelopeField {
    const defaults = defaultConfig(props.field.columns || []);
    return { name: '', type: String(defaults.type || ''), source: String(defaults.source || ''), required: Boolean(defaults.required) };
  }
  // 新增一行：行集合由父组件持有，这里交回父组件追加。
  function addRow() {
    emit('update:rows', [...props.rows, newRow()]);
  }
  function addChild(row: EnvelopeField) {
    row.children ??= [];
    row.children.push(newRow());
  }
  function changeType(row: EnvelopeField, type: string) {
    row.type = type;
    if (type === 'OBJECT') {
      delete row.source;
      addChild(row);
    } else {
      delete row.children;
      row.source ??= newRow().source;
    }
  }
  function changeSource(row: EnvelopeField, source: string) {
    row.source = source;
    if (source === 'request_param' && !props.field.requestParamNames?.includes(row.name)) row.name = '';
  }
  function move(rows: EnvelopeField[], index: number, step: number) {
    rows.splice(index + step, 0, ...rows.splice(index, 1));
  }
</script>

<style scoped lang="less">
  .fields-scroll {
    overflow-x: auto;
    margin: 10px 0;
  }
  .fields {
    width: 100%;
    min-width: 730px;
    table-layout: fixed;
    border-collapse: collapse;
  }
  .cell {
    padding: 8px;
    text-align: left;
    border-bottom: 1px solid var(--sp-color-border-weak);
  }
  .cell[scope],
  .nested {
    background: var(--sp-color-fill-subtle);
  }
  .cell :deep(.ant-select) {
    width: 100%;
  }
  .nested .name {
    padding-left: 24px;
  }
  .actions {
    white-space: nowrap;
  }
  .required {
    text-align: center;
  }
</style>
