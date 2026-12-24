<template>
  <!-- 统计瓦片组（设计稿 u-audit-summary）：页面统计条用 size="lg"（20px 数值），
       详情摘要条统计徽标用 size="sm"。#17 任务实例统计条与 C1/C2/C3 摘要条共用。 -->
  <div :class="['stat-tiles', `stat-tiles--${size}`]">
    <component
      :is="clickable ? 'button' : 'div'"
      v-for="tile in tiles"
      :key="tile.label"
      type="button"
      class="stat-tiles__tile"
      :class="[tile.tone ? `is-${tile.tone}` : '', { 'is-clickable': clickable }]"
      :title="tile.hint"
      @click="clickable && emit('tileClick', tile)"
    >
      <span class="stat-tiles__label">{{ tile.label }}</span>
      <b class="stat-tiles__value">{{ tile.value ?? '-' }}</b>
    </component>
  </div>
</template>

<script lang="ts" setup>
  import type { StatTile } from './types';

  withDefaults(
    defineProps<{
      tiles: StatTile[];
      size?: 'sm' | 'lg';
      clickable?: boolean;
    }>(),
    {
      size: 'sm',
      clickable: false,
    },
  );

  const emit = defineEmits<{ (event: 'tileClick', tile: StatTile): void }>();
</script>

<style scoped lang="less">
  .stat-tiles {
    display: grid;
    min-width: 0;

    &--sm {
      grid-auto-flow: column;
      gap: 6px;
      grid-auto-columns: max-content;
    }

    &--lg {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;
    }
  }

  .stat-tiles__tile {
    display: flex;
    flex-direction: column;
    min-width: 0;

    &.is-clickable {
      cursor: pointer;

      &:hover .stat-tiles__value {
        color: var(--sp-color-text-brand);
      }
    }
  }

  .stat-tiles__label {
    display: block;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .stat-tiles__value {
    display: block;
    margin-top: 2px;
    color: var(--sp-color-text-primary);
    font-weight: 600;
  }

  /* 尺寸档位：sm = 摘要条内联横排（label 与 value 同基线单行、竖线分隔，与标题行基线对齐）；
     lg = 页面统计条（对齐设计稿 20px/28px 数值与 subtle 底块） */
  .stat-tiles--sm {
    display: flex;
    align-items: baseline;

    .stat-tiles__tile {
      flex-direction: row;
      gap: 6px;
      align-items: baseline;
      padding-right: 14px;
      margin-right: 14px;
      border-right: 1px solid var(--sp-color-border-default);

      &:last-child {
        padding-right: 0;
        margin-right: 0;
        border-right: 0;
      }
    }

    .stat-tiles__label {
      font-size: 11px;
      line-height: 18px;
      white-space: nowrap;
    }

    .stat-tiles__value {
      margin-top: 0;
      color: var(--sp-color-text-secondary);
      font-size: 13px;
      line-height: 18px;
      font-weight: 600;
      white-space: nowrap;
    }
  }

  .stat-tiles--lg {
    .stat-tiles__tile {
      padding: 10px 12px;
      background: var(--sp-color-fill-subtle);
      border: 1px solid var(--sp-color-border-default);
      border-radius: var(--sp-border-radius-large);
    }

    .stat-tiles__value {
      font-size: 20px;
      line-height: 28px;
    }

    .is-success .stat-tiles__value {
      color: var(--sp-success-6);
    }

    .is-primary .stat-tiles__value {
      color: var(--sp-color-text-brand);
    }

    .is-danger .stat-tiles__value {
      color: var(--sp-danger-6);
    }

    .is-warning .stat-tiles__value {
      color: var(--sp-warning-6);
    }
  }

  @media (max-width: 640px) {
    .stat-tiles--lg {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
