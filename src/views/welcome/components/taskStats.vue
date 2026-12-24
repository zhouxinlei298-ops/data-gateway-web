<template>
  <SpASpin :spinning="loading" :styles="{ root: { width: '100%', height: '100%' }, container: { height: '100%' } }">
    <SpACard
      :styles="{
        root: { display: 'flex', flexDirection: 'column', height: '100%' },
        header: { paddingBottom: '0', border: 0 },
        body: {
          flex: '1 1 auto',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          padding: '10px 20px 14px 20px',
        },
      }"
      :title="translate('welcome.statsTitle')"
    >
      <div class="stats-body">
        <div class="stats-main">
          <div class="stats-main-value">{{ stats.total }}</div>
          <div class="stats-main-label">{{ translate('welcome.statsTotal') }}</div>
        </div>
        <div class="stats-sub">
          <div class="stats-sub-item">
            <div class="stats-sub-value is-success">{{ stats.success }}</div>
            <div class="stats-sub-label">{{ translate('welcome.statsSuccess') }}</div>
          </div>
          <div class="stats-sub-item">
            <div class="stats-sub-value is-failed">{{ stats.failed }}</div>
            <div class="stats-sub-label">{{ translate('welcome.statsFailed') }}</div>
          </div>
          <div class="stats-sub-item">
            <div class="stats-sub-value is-rate">{{ successRate }}</div>
            <div class="stats-sub-label">{{ translate('welcome.statsRate') }}</div>
          </div>
        </div>
        <div class="stats-meta">
          <span>{{ translate('welcome.statsTasks') }} {{ stats.taskCount }}</span>
          <i></i>
          <span>{{ translate('welcome.statsApps') }} {{ stats.sourceAppCount }}</span>
          <i></i>
          <span>{{ translate('welcome.statsUntil') }} {{ stats.lastStatDate || '-' }}</span>
        </div>
      </div>
    </SpACard>
  </SpASpin>
</template>

<script setup lang="ts">
  import { useLoading } from '@sparkzxl/ui-components';
  import { dailyStatsSummary } from '@/api/task-instance';
  import { translate } from '@/locale';

  const { loading, setLoading } = useLoading(true);
  const stats = ref({ total: 0, success: 0, failed: 0, taskCount: 0, sourceAppCount: 0, lastStatDate: '' });

  /** 成功率 = 成功/请求次数，一位小数；无数据时显示 -。 */
  const successRate = computed(() => {
    if (!stats.value.total) return '-';
    return `${((stats.value.success / stats.value.total) * 100).toFixed(1)}%`;
  });

  /** 读取任务执行累计统计（sys_transform_task_daily_stats 跨租户汇总）。 */
  const loadStats = async () => {
    try {
      const summary = await dailyStatsSummary();
      stats.value = {
        total: Number(summary?.totalCount ?? 0),
        success: Number(summary?.successCount ?? 0),
        failed: Number(summary?.failedCount ?? 0),
        taskCount: Number(summary?.taskCount ?? 0),
        sourceAppCount: Number(summary?.sourceAppCount ?? 0),
        lastStatDate: String(summary?.lastStatDate ?? ''),
      };
    } finally {
      setLoading(false);
    }
  };
  loadStats();
</script>

<style scoped lang="less">
  .stats-body {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    justify-content: space-between;
    padding: 8px 0 2px;
  }

  .stats-main {
    text-align: center;
  }

  .stats-main-value {
    color: rgb(var(--sp-primary-6));
    font-size: 30px;
    font-weight: 650;
    line-height: 38px;
    font-variant-numeric: tabular-nums;
  }

  .stats-main-label {
    margin-top: 2px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .stats-sub {
    display: flex;
  }

  .stats-sub-item {
    flex: 1 1 0;
    min-width: 0;
    text-align: center;

    & + .stats-sub-item {
      border-left: 1px solid var(--sp-color-border-weak);
    }
  }

  .stats-sub-value {
    color: var(--sp-color-text-primary);
    font-size: 20px;
    font-weight: 600;
    line-height: 28px;
    font-variant-numeric: tabular-nums;

    &.is-success {
      color: var(--sp-success-6);
    }

    &.is-failed {
      color: var(--sp-danger-6);
    }

    &.is-rate {
      color: rgb(var(--sp-primary-6));
    }
  }

  .stats-sub-label {
    margin-top: 2px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .stats-meta {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding-top: 10px;
    border-top: 1px solid var(--sp-color-border-weak);
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    white-space: nowrap;

    i {
      flex: none;
      width: 1px;
      height: 10px;
      background: var(--sp-color-border-strong);
    }
  }
</style>
