<template>
  <SpASpin :spinning="false" style="width: 100%">
    <SpACard class="analysis-card" :styles="{ header: { paddingBottom: '0', border: 0 }, body: { padding: '10px 20px 18px 20px' } }">
      <template #title>
        {{ translate('workplace.monthTaskRank') }}
      </template>
      <div class="chart-table-layout">
        <div class="chart-side">
          <SpChart height="230px" :option="chartOption" />
        </div>
        <div class="table-side">
          <div class="table-header">
            <span>任务</span>
            <span>调用</span>
            <span>成功</span>
            <span>失败</span>
          </div>
          <div class="table-body">
            <div v-for="item in taskRecords" :key="item.name" class="table-row">
              <span class="name" :title="item.name">{{ item.name }}</span>
              <span>{{ item.totalCount.toLocaleString() }}</span>
              <span class="success">{{ item.successCount.toLocaleString() }}</span>
              <span class="failed">{{ item.failedCount.toLocaleString() }}</span>
            </div>
          </div>
          <div v-if="!taskRecords.length" class="empty-text">
            {{ translate('workplace.noMonthStats') }}
          </div>
        </div>
      </div>
    </SpACard>
  </SpASpin>
</template>

<script setup lang="ts">
  import useChartOption from '@/hooks/chart-option';
  import { translate } from '@/locale';

  interface DailyStatsDimension {
    name?: string;
    totalCount?: number;
    successCount?: number;
    failedCount?: number;
  }

  interface Props {
    value?: {
      monthTaskStats?: DailyStatsDimension[];
    };
  }

  const props = withDefaults(defineProps<Props>(), {
    value: () => ({}),
  });

  const taskRecords = computed(() =>
    [...(props.value?.monthTaskStats || [])]
      .map((item) => ({
        name: item.name || '未命名任务',
        totalCount: Number(item.totalCount || 0),
        successCount: Number(item.successCount || 0),
        failedCount: Number(item.failedCount || 0),
      }))
      .slice(0, 10),
  );
  const totalCount = computed(() => taskRecords.value.reduce((sum, item) => sum + item.totalCount, 0));

  const { chartOption } = useChartOption((isDark) => {
    const axisColor = isDark ? 'rgba(255, 255, 255, 0.7)' : '#4E5969';
    const data = taskRecords.value.map((item) => ({
      name: item.name,
      value: item.totalCount,
    }));
    return {
      tooltip: {
        show: true,
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)',
        confine: true,
      },
      legend: {
        show: false,
      },
      graphic: taskRecords.value.length
        ? [
            {
              type: 'text',
              left: 'center',
              top: '43%',
              style: {
                text: '月度调用',
                textAlign: 'center',
                fill: axisColor,
                fontSize: 12,
              },
            },
            {
              type: 'text',
              left: 'center',
              top: '53%',
              style: {
                text: totalCount.value.toLocaleString(),
                textAlign: 'center',
                fill: isDark ? '#ffffffb3' : '#1D2129',
                fontSize: 20,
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
          name: '调用次数',
          type: 'pie',
          radius: ['56%', '74%'],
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

  .chart-side {
    min-width: 0;
  }

  .table-side {
    min-width: 0;
  }

  .table-header,
  .table-row {
    display: grid;
    grid-template-columns: minmax(0, 1.5fr) 64px 64px 64px;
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
    height: 36px;
    color: var(--sp-color-text-secondary);
    font-size: 13px;
    border-bottom: 1px solid var(--sp-color-fill-selected);
  }

  .table-body {
    max-height: 220px;
    overflow-y: auto;
  }

  .name {
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .success {
    color: var(--sp-success-6);
  }

  .failed {
    color: var(--sp-danger-6);
  }

  .empty-text {
    padding-top: 90px;
    color: var(--sp-color-text-tertiary);
    text-align: center;
  }
</style>
