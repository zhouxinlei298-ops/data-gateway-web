<template>
  <SpASpin :spinning="false" style="width: 100%">
    <SpACard class="analysis-card" :styles="{ header: { paddingBottom: '0', border: 0 }, body: { padding: '10px 20px 18px 20px' } }">
      <template #title>
        {{ translate('workplace.monthSuccessFailRatio') }}
      </template>
      <div class="chart-table-layout">
        <div class="chart-side">
          <SpChart height="230px" :option="chartOption" />
        </div>
        <div class="table-side">
          <div class="table-header">
            <span>类型</span>
            <span>次数</span>
            <span>占比</span>
          </div>
          <div v-for="item in ratioRows" :key="item.name" class="table-row">
            <span class="name">
              <i class="legend-dot" :style="{ backgroundColor: item.color }"></i>
              {{ item.name }}
            </span>
            <span>{{ item.count.toLocaleString() }}</span>
            <span :class="item.type">{{ item.percent.toFixed(2) }}%</span>
          </div>
          <div class="summary-row">
            <span>{{ translate('workplace.monthTotal') }}</span>
            <strong>{{ totalCount.toLocaleString() }}</strong>
          </div>
        </div>
      </div>
    </SpACard>
  </SpASpin>
</template>

<script setup lang="ts">
  import useChartOption from '@/hooks/chart-option';
  import { translate } from '@/locale';

  interface Props {
    value?: {
      monthSuccessCount?: number;
      monthFailedCount?: number;
      monthTotalCount?: number;
      monthSuccessRate?: number;
    };
  }

  const props = withDefaults(defineProps<Props>(), {
    value: () => ({}),
  });

  const successCount = computed(() => Number(props.value?.monthSuccessCount || 0));
  const failedCount = computed(() => Number(props.value?.monthFailedCount || 0));
  const totalCount = computed(() => Number(props.value?.monthTotalCount || 0));
  const rate = computed(() => Number(props.value?.monthSuccessRate || 0));
  const hasData = computed(() => totalCount.value > 0);
  const ratioRows = computed(() => [
    {
      name: translate('workplace.monthSuccessCount'),
      count: successCount.value,
      percent: totalCount.value ? (successCount.value * 100) / totalCount.value : 0,
      color: '#00B42A',
      type: 'success',
    },
    {
      name: translate('workplace.monthFailedCount'),
      count: failedCount.value,
      percent: totalCount.value ? (failedCount.value * 100) / totalCount.value : 0,
      color: '#F53F3F',
      type: 'failed',
    },
  ]);

  const { chartOption } = useChartOption((isDark) => {
    const axisColor = isDark ? 'rgba(255, 255, 255, 0.7)' : '#4E5969';
    const data = hasData.value
      ? [
          { name: translate('workplace.monthSuccessCount'), value: successCount.value },
          { name: translate('workplace.monthFailedCount'), value: failedCount.value },
        ]
      : [];
    return {
      legend: {
        show: false,
      },
      tooltip: {
        show: true,
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)',
        confine: true,
      },
      graphic: hasData.value
        ? [
            {
              type: 'text',
              left: 'center',
              top: '36%',
              style: {
                text: translate('workplace.successRate'),
                textAlign: 'center',
                fill: axisColor,
                fontSize: 13,
              },
            },
            {
              type: 'text',
              left: 'center',
              top: '47%',
              style: {
                text: `${rate.value.toFixed(2)}%`,
                textAlign: 'center',
                fill: successCount.value >= failedCount.value ? '#00B42A' : '#F53F3F',
                fontSize: 22,
                fontWeight: 600,
              },
            },
          ]
        : {
            type: 'text',
            left: 'center',
            top: 'middle',
            style: {
              text: translate('workplace.noMonthStats'),
              fill: axisColor,
              fontSize: 14,
            },
          },
      series: [
        {
          type: 'pie',
          radius: ['48%', '64%'],
          center: ['50%', '50%'],
          avoidLabelOverlap: false,
          label: {
            show: false,
          },
          labelLine: {
            show: false,
          },
          itemStyle: {
            borderColor: isDark ? '#232324' : '#fff',
            borderWidth: 2,
          },
          data,
          color: ['#00B42A', '#F53F3F'],
        },
      ],
    };
  });
</script>

<style scoped lang="less">
  .analysis-card {
    height: 100%;
    border-radius: 5px;
    box-shadow: 0 2px 10px rgba(29, 33, 41, 0.06);
  }

  .chart-table-layout {
    display: grid;
    grid-template-columns: 230px minmax(0, 1fr);
    gap: 20px;
    align-items: center;
    height: 270px;
  }

  .chart-side,
  .table-side {
    min-width: 0;
  }

  .table-header,
  .table-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 100px 90px;
    gap: 10px;
    align-items: center;
  }

  .table-header {
    padding-bottom: 10px;
    color: var(--sp-color-text-tertiary);
    font-size: 13px;
    font-weight: 600;
    border-bottom: 1px solid var(--sp-color-border-default);
  }

  .table-row {
    height: 42px;
    color: var(--sp-color-text-secondary);
    font-size: 14px;
    border-bottom: 1px solid var(--sp-color-fill-selected);
  }

  .name {
    display: inline-flex;
    align-items: center;
    color: var(--sp-color-text-primary);
    font-weight: 600;
  }

  .legend-dot {
    width: 8px;
    height: 8px;
    margin-right: 8px;
    border-radius: 50%;
  }

  .success {
    color: var(--sp-success-6);
  }

  .failed {
    color: var(--sp-danger-6);
  }

  .summary-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 18px;
    padding: 14px 16px;
    color: var(--sp-color-text-secondary);
    background: var(--sp-color-fill-subtle);
    border-radius: 10px;

    strong {
      color: var(--sp-color-text-primary);
      font-size: 20px;
    }
  }
</style>
