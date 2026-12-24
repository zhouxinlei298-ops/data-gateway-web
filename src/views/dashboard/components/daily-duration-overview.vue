<template>
  <SpACard
    class="analysis-card"
    :title="translate('workplace.monthDurationOverview')"
    :styles="{ header: { paddingBottom: '0', border: 0 }, body: { padding: '10px 20px 18px 20px' } }"
  >
    <div class="duration-overview">
      <div class="primary-metric avg">
        <span>平均耗时</span>
        <strong>{{ stats.monthAvgDuration.toLocaleString() }} <em>ms</em></strong>
      </div>
      <div class="metric-list">
        <div v-for="item in durationItems" :key="item.label" class="metric-card" :class="item.type">
          <span>{{ item.label }}</span>
          <strong>{{ item.value.toLocaleString() }} <em>ms</em></strong>
        </div>
      </div>
    </div>
  </SpACard>
</template>

<script setup lang="ts">
  import { translate } from '@/locale';

  interface Props {
    value?: {
      monthAvgDuration?: number;
      monthMaxDuration?: number;
      monthMinDuration?: number;
    };
  }

  const props = withDefaults(defineProps<Props>(), {
    value: () => ({}),
  });

  const stats = computed(() => ({
    monthAvgDuration: Number(props.value?.monthAvgDuration || 0),
    monthMaxDuration: Number(props.value?.monthMaxDuration || 0),
    monthMinDuration: Number(props.value?.monthMinDuration || 0),
  }));

  const durationItems = computed(() => [
    { label: '最大耗时', value: stats.value.monthMaxDuration, type: 'max' },
    { label: '最小耗时', value: stats.value.monthMinDuration, type: 'min' },
  ]);
</script>

<style scoped lang="less">
  .analysis-card {
    height: 100%;
    border-radius: 5px;
    box-shadow: 0 2px 10px rgba(29, 33, 41, 0.06);
  }

  .duration-overview {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    gap: 18px;
    height: 270px;
  }

  .primary-metric {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-width: 0;
    padding: 24px;
    background: var(--sp-color-fill-subtle);
    border: 1px solid rgba(var(--sp-primary-rgb-6), 0.18);
    border-radius: 14px;

    span {
      color: var(--sp-primary-6);
      font-size: 14px;
      font-weight: 600;
    }

    strong {
      margin-top: 16px;
      color: var(--sp-primary-6);
      font-size: 34px;
      font-weight: 700;
      line-height: 1.2;
    }

    em {
      color: rgba(var(--sp-primary-rgb-6), 0.72);
      font-size: 14px;
      font-style: normal;
      font-weight: 500;
    }
  }

  .metric-list {
    display: grid;
    grid-template-rows: repeat(2, 1fr);
    gap: 14px;
    min-width: 0;
  }

  .metric-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 18px;
    color: var(--sp-color-text-secondary);
    background: var(--sp-color-surface-container);
    border: 1px solid var(--sp-color-border-default);
    border-radius: 12px;

    strong {
      margin-top: 10px;
      color: var(--sp-color-text-primary);
      font-size: 22px;
      font-weight: 600;
    }

    em {
      color: var(--sp-color-text-tertiary);
      font-size: 12px;
      font-style: normal;
    }
  }

  .metric-card.max {
    background: color-mix(in srgb, var(--sp-warning-6) 8%, transparent);
    border-color: color-mix(in srgb, var(--sp-warning-6) 24%, transparent);

    span,
    strong {
      color: var(--sp-warning-6);
    }

    em {
      color: color-mix(in srgb, var(--sp-warning-6) 72%, transparent);
    }
  }

  .metric-card.min {
    background: color-mix(in srgb, var(--sp-success-6) 8%, transparent);
    border-color: color-mix(in srgb, var(--sp-success-6) 24%, transparent);

    span,
    strong {
      color: var(--sp-success-6);
    }

    em {
      color: color-mix(in srgb, var(--sp-success-6) 72%, transparent);
    }
  }
</style>
