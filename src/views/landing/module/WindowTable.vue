<script setup lang="ts">
  import { computed } from 'vue';
  import UiIcon from './UiIcon.vue';
  import type { TableCell, TableColumn, TableDetail } from './window-data';

  const props = defineProps<{
    columns: readonly TableColumn[];
    rows: readonly (readonly TableCell[])[];
    selected?: number;
    title?: string;
    detail?: TableDetail;
  }>();

  /** 列模板：宽窄两套，窄窗口收起次要列后自动改用窄模板。 */
  const templates = computed(() => {
    const widthOf = (index: number) => (index === 0 ? 'minmax(0, 1.7fr)' : 'minmax(0, 1fr)');
    const wide = props.columns.map((_, index) => widthOf(index)).join(' ');
    let visible = 0;
    const narrow = props.columns
      .filter((column) => !column.narrow)
      .map(() => widthOf(visible++))
      .join(' ');
    /* 窄模板的列数就是可见列数：隐藏的次要列不再占轨，剩下的单元格不会挤进隐式列 */
    return { wide, narrow, narrowCount: visible };
  });

  const isText = (cell: TableCell): cell is string => typeof cell === 'string';
</script>

<template>
  <div class="awt-block">
    <p v-if="title" class="awt-block__title">{{ title }}</p>
    <div
      class="awt awt--dyn"
      :class="'awt--cols-' + templates.narrowCount"
      :style="{ '--tpl-wide': templates.wide, '--tpl-narrow': templates.narrow }"
    >
      <div class="awt__row awt__head">
        <span v-for="column in columns" :key="column.label" :class="{ 'awt--md': column.narrow }">{{ column.label }}</span>
      </div>
      <div v-for="(row, rowIndex) in rows" :key="rowIndex" class="awt__row" :class="{ 'is-sel': rowIndex === selected }">
        <template v-for="(cell, cellIndex) in row" :key="cellIndex">
          <span v-if="isText(cell)" :class="{ 'awt--md': columns[cellIndex]?.narrow }">{{ cell }}</span>
          <span v-else-if="cell.link" class="aw-link" :class="{ 'awt--md': columns[cellIndex]?.narrow }">
            <i class="aw-link__tag">源</i>{{ cell.link.source }}
            <UiIcon name="arrow-right" />
            <i class="aw-link__tag">目标</i>{{ cell.link.target }}
          </span>
          <span v-else-if="cell.config" class="aw-config" :class="{ 'awt--md': columns[cellIndex]?.narrow }">
            <b>{{ cell.config.enabled }}/{{ cell.config.total }}</b>
            <span>查看转换配置</span>
          </span>
          <span v-else-if="cell.instance" class="aw-two" :class="{ 'awt--md': columns[cellIndex]?.narrow }">
            <b class="aw-mono">{{ cell.instance.id }}</b>
            <span>{{ cell.instance.task }}</span>
          </span>
          <span v-else-if="cell.fieldMap" class="aw-two" :class="{ 'awt--md': columns[cellIndex]?.narrow }">
            <b class="aw-mono">{{ cell.fieldMap.from }} → {{ cell.fieldMap.to }}</b>
            <span>{{ cell.fieldMap.fromName }} → {{ cell.fieldMap.toName }}</span>
          </span>
          <span v-else-if="cell.pair" class="aw-pair" :class="{ 'awt--md': columns[cellIndex]?.narrow }">
            <b class="aw-mono">{{ cell.pair.source }}</b>
            <UiIcon name="arrow-right" />
            <b class="aw-mono">{{ cell.pair.target }}</b>
          </span>
          <span v-else-if="cell.status" class="aw-st" :class="[`aw-st--${cell.status}`, { 'awt--md': columns[cellIndex]?.narrow }]">{{
            cell.text
          }}</span>
          <span v-else-if="cell.chip" class="ui-chip" :class="{ 'ui-chip--accent': cell.chipOn, 'awt--md': columns[cellIndex]?.narrow }">{{
            cell.text
          }}</span>
          <span v-else :class="{ 'awt__name': cell.name, 'aw-mono': cell.mono, 'awt--md': columns[cellIndex]?.narrow }">{{
            cell.text
          }}</span>
        </template>
      </div>
    </div>
    <div v-if="detail" class="aw-detail">
      <UiIcon :name="detail.icon" />
      <b>{{ detail.title }}</b>
      <span v-for="part in detail.parts" :key="part">{{ part }}</span>
    </div>
  </div>
</template>
