<template>
  <!-- 详情弹窗顶部摘要条（设计稿「接口与模型结构 Pattern」u-contract-page__head）：
       主行 = 方法徽标 + 标题 + 副标题 + 状态胶囊 + 右侧操作区；
       统计行 = 独立一行横排（避免与标题换行混排导致错位）。
       C1 接口详情 / C2 模型详情 / C3 工作流实例详情共用同一结构。 -->
  <header class="detail-summary">
    <div class="detail-summary__main">
      <span v-if="badge" class="detail-summary__badge" :title="badge">{{ badge }}</span>
      <div class="detail-summary__heading">
        <h3 class="detail-summary__name" :title="title">{{ title }}</h3>
        <span v-if="description" class="detail-summary__desc" :title="description">{{ description }}</span>
      </div>
      <SpATag v-if="statusLabel" :color="statusColor">{{ statusLabel }}</SpATag>
      <div v-if="$slots.actions" class="detail-summary__actions">
        <slot name="actions" />
      </div>
    </div>
    <div v-if="stats?.length" class="detail-summary__stats-row">
      <StatTiles size="sm" :tiles="stats" />
    </div>
  </header>
</template>

<script lang="ts" setup>
  import StatTiles from '@/components/stat-tiles/index.vue';
  import type { StatTile } from '@/components/stat-tiles/types';

  defineProps<{
    /** 左侧方法徽标（如 GET/POST）；模型/实例场景可省略 */
    badge?: string;
    title: string;
    /** 标题下方副标题：接口传「路径 · 应用：xx」，模型传「编码 · 版本」，实例传「实例编号 · 工作流」 */
    description?: string;
    statusLabel?: string;
    statusColor?: string;
    stats?: StatTile[];
  }>();
</script>

<style scoped lang="less">
  .detail-summary {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 13px 16px;
    background: var(--sp-color-surface-container);
    border-bottom: 1px solid var(--sp-color-border-default);
  }

  .detail-summary__main {
    display: flex;
    gap: 10px;
    /* 主行顶对齐：单行状态胶囊随 22px 标题行落位；center 会把它悬在两行 heading 中间 */
    align-items: flex-start;
    min-width: 0;
  }

  /* 方法徽标：对齐设计稿 u-contract-method（26px 高、等宽字体、primary soft 底） */
  .detail-summary__badge {
    display: inline-flex;
    flex: 0 0 auto;
    /* 26px 徽标相对 22px 标题行上移 2px，视觉与标题文字垂直居中 */
    margin-top: -2px;
    align-items: center;
    height: 26px;
    padding: 0 8px;
    color: var(--sp-color-text-brand);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    font-weight: 700;
    background: var(--sp-primary-soft);
    border-radius: var(--sp-border-radius-base);
  }

  .detail-summary__heading {
    min-width: 0;
  }

  .detail-summary__name {
    margin: 0;
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-size: 15px;
    font-weight: 600;
    line-height: 22px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* 副标题：设计稿用等宽字体承载路径类信息（u-contract-title div > span） */
  .detail-summary__desc {
    display: block;
    margin-top: 1px;
    overflow: hidden;
    color: var(--sp-color-text-tertiary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    line-height: 18px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* 统计行：独占一行横排，与副标题基线对齐；窄视口才换行 */
  .detail-summary__stats-row {
    display: flex;
    min-width: 0;
  }

  .detail-summary__actions {
    display: flex;
    /* 操作区保持整行垂直居中，不随主行顶对齐 */
    align-self: center;
    flex: 0 0 auto;
    gap: 8px;
    align-items: center;
    margin-left: auto;
  }

  @media (max-width: 640px) {
    .detail-summary__main {
      flex-wrap: wrap;
    }

    .detail-summary__actions {
      margin-left: 0;
    }
  }
</style>
