<template>
  <div class="container">
    <SpASpin v-if="loadingActive === true" class="page-loading-overlay" size="large" description="加载中..." />
    <div class="stats-toolbar">
      <div class="toolbar-left">
        <span class="toolbar-label">{{ translate('workplace.statsMonth') }}:</span>
        <SpADatePicker
          v-model:value="statsMonth"
          picker="month"
          value-format="YYYY-MM"
          class="month-picker"
          :placeholder="translate('workplace.statsMonth')"
          :disabled-date="(current: string | number | dayjs.Dayjs | Date | null | undefined) => dayjs(current).isAfter(dayjs())"
          :allow-clear="false"
          @change="handleMonthChange"
        />
        <SpAButton class="refresh-btn" :loading="statsLoading" :disabled="statsLoading" @click="handleRefresh">
          {{ translate('workplace.refresh') }}
        </SpAButton>
      </div>
      <div class="toolbar-right">
        <span class="toolbar-label">{{ translate('workplace.granularity') }}:</span>
        <SpASelect v-model:value="granularity" class="granularity-select" :options="granularityOptions" />
      </div>
    </div>
    <SpARow>
      <SpACol :span="24" class="panel trend-panel">
        <DailyTrendChart :value="transformTaskStats" />
      </SpACol>
    </SpARow>
    <SpARow :gutter="[12, 10]" style="margin-top: 5px">
      <SpACol :xs="24" :sm="24" :md="12" :lg="12" :xl="12" class="analysis-col">
        <DailyTaskChart :value="transformTaskStats" />
      </SpACol>
      <SpACol :xs="24" :sm="24" :md="12" :lg="12" :xl="12" class="analysis-col">
        <TaskDurationChart :value="transformTaskStats" />
      </SpACol>
      <SpACol :xs="24" :sm="24" :md="12" :lg="12" :xl="12" class="analysis-col">
        <SuccessFailPercent :value="transformTaskStats" />
      </SpACol>
      <SpACol :xs="24" :sm="24" :md="12" :lg="12" :xl="12" class="analysis-col">
        <DailyDurationOverview :value="transformTaskStats" />
      </SpACol>
    </SpARow>
  </div>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue';
  import { useRequestLoading } from '@sparkzxl/ui-components';
  import dayjs from 'dayjs';
  import { workspaceTransformTaskMonthStats } from '@/api/workspace';
  import { translate } from '@/locale';
  import DailyTrendChart from './components/daily-trend-chart.vue';
  import DailyTaskChart from './components/daily-task-chart.vue';
  import TaskDurationChart from './components/task-duration-chart.vue';
  import SuccessFailPercent from './components/success-fail-percent.vue';
  import DailyDurationOverview from './components/daily-duration-overview.vue';

  const transformTaskStats = ref();
  const statsMonth = ref<string>(dayjs().format('YYYY-MM'));
  const granularity = ref('month');
  const granularityOptions = computed(() => [{ label: translate('workplace.byMonth'), value: 'month' }]);
  const { active, track } = useRequestLoading({ minDuration: 200 });
  const loadingActive = computed(() => active.value);
  const statsLoading = ref(false);

  const fetchStats = async (month?: string) => {
    if (statsLoading.value) {
      return;
    }
    statsLoading.value = true;
    try {
      transformTaskStats.value = await track(workspaceTransformTaskMonthStats(month));
    } finally {
      statsLoading.value = false;
    }
  };

  const handleMonthChange = async () => {
    await fetchStats(statsMonth.value);
  };

  const handleRefresh = async () => {
    await fetchStats(statsMonth.value);
  };
  fetchStats(statsMonth.value);
</script>

<style lang="less" scoped>
  .page-loading-overlay {
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: rgba(255, 255, 255, 0.45);
  }

  .container {
    background-color: var(--sp-color-surface-subtle);
    height: calc(100vh - 20vh);
    overflow-y: auto;
  }

  .stats-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
    padding: 18px 20px;
    background: var(--sp-color-surface-container);
    border: 1px solid var(--sp-color-border-default);
    border-radius: 5px;
    box-shadow: 0 2px 10px rgba(29, 33, 41, 0.06);
  }

  .toolbar-left,
  .toolbar-right {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .toolbar-label {
    color: var(--sp-color-text-primary);
    font-size: 15px;
    font-weight: 600;
    white-space: nowrap;
  }

  .month-picker {
    width: 160px;
  }

  .refresh-btn {
    height: 40px;
    padding: 0 18px;
    border-radius: 10px;
    box-shadow: 0 2px 8px rgba(29, 33, 41, 0.08);
  }

  .granularity-select {
    width: 132px;
  }

  @media (max-width: 768px) {
    .stats-toolbar {
      align-items: flex-start;
      flex-direction: column;
      gap: 14px;
    }

    .toolbar-left,
    .toolbar-right {
      flex-wrap: wrap;
      width: 100%;
    }
  }

  .panel {
    background-color: var(--sp-color-surface-container);
    border-radius: 4px;
    height: 380px;
  }

  .trend-panel {
    height: 380px;
  }

  .analysis-col {
    height: 360px;
  }
</style>
