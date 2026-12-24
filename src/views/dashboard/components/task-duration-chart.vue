<template>
  <SpASpin :spinning="false" style="width: 100%">
    <SpACard class="analysis-card" :styles="{ header: { paddingBottom: '0', border: 0 }, body: { padding: '10px 20px 18px 20px' } }">
      <template #title>
        {{ translate('workplace.monthTaskDuration') }}
      </template>
      <SpChart height="270px" :option="chartOption" />
    </SpACard>
  </SpASpin>
</template>

<script setup lang="ts">
  import useChartOption from '@/hooks/chart-option';
  import { translate } from '@/locale';

  interface DailyStatsDimension {
    name?: string;
    avgDuration?: number;
  }

  interface Props {
    value?: {
      monthTaskStats?: DailyStatsDimension[];
    };
  }

  const props = withDefaults(defineProps<Props>(), {
    value: () => ({}),
  });

  const taskStats = computed(() => props.value?.monthTaskStats || []);
  const sortedStats = computed(() =>
    [...taskStats.value]
      .map((item) => ({ name: item.name || '未命名任务', avgDuration: Number(item.avgDuration || 0) }))
      .sort((a, b) => b.avgDuration - a.avgDuration)
      .slice(0, 10),
  );

  const { chartOption } = useChartOption((isDark) => {
    const records = [...sortedStats.value].reverse();
    const axisColor = isDark ? 'rgba(255, 255, 255, 0.7)' : '#4E5969';
    return {
      grid: {
        left: 12,
        right: 56,
        top: 28,
        bottom: 28,
        containLabel: true,
      },
      tooltip: {
        trigger: 'axis',
        confine: true,
        axisPointer: {
          type: 'shadow',
        },
        formatter: (params: any) => {
          const item = Array.isArray(params) ? params[0] : params;
          return `${item.name}<br/>平均耗时: <b>${Number(item.value).toLocaleString()} ms</b>`;
        },
      },
      xAxis: {
        type: 'value',
        axisLabel: {
          color: axisColor,
          formatter: '{value} ms',
        },
        axisLine: {
          show: false,
        },
        axisTick: {
          show: false,
        },
        splitLine: {
          lineStyle: {
            color: isDark ? '#333335' : '#E5E6EB',
          },
        },
      },
      yAxis: {
        type: 'category',
        data: records.map((item) => item.name),
        axisLabel: {
          color: axisColor,
          width: 150,
          overflow: 'truncate',
        },
        axisLine: {
          show: false,
        },
        axisTick: {
          show: false,
        },
      },
      graphic: sortedStats.value.length
        ? undefined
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
          name: translate('workplace.monthAvgDuration'),
          type: 'bar',
          barMaxWidth: 22,
          barCategoryGap: '48%',
          data: records.map((item) => item.avgDuration),
          itemStyle: {
            color: '#FF7D00',
            borderRadius: [0, 4, 4, 0],
          },
          label: {
            show: true,
            position: 'right',
            formatter: (params: any) => `${Number(params.value).toLocaleString()} ms`,
            color: axisColor,
            fontSize: 11,
          },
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
</style>
