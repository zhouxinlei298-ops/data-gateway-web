<template>
  <SpASpin :spinning="false" style="width: 100%">
    <SpACard :styles="{ header: { paddingBottom: '0', border: 0 }, body: { padding: '10px 20px 0 20px' } }">
      <template #title>
        {{ translate('workplace.monthDailyTrend') }}
      </template>
      <SpChart height="310px" :option="chartOption" />
    </SpACard>
  </SpASpin>
</template>

<script setup lang="ts">
  import useChartOption from '@/hooks/chart-option';
  import { translate } from '@/locale';

  interface DailyTrend {
    date?: string;
    totalCount?: number;
    successCount?: number;
    failedCount?: number;
  }

  interface Props {
    value?: {
      monthDailyTrend?: DailyTrend[];
    };
  }

  const props = withDefaults(defineProps<Props>(), {
    value: () => ({}),
  });

  const trendData = computed(() => props.value?.monthDailyTrend || []);
  const hasData = computed(() => trendData.value.some((item) => Number(item.totalCount || 0) > 0));

  const { chartOption } = useChartOption((isDark) => {
    const axisColor = isDark ? 'rgba(255, 255, 255, 0.7)' : '#4E5969';
    const splitColor = isDark ? '#333335' : '#E5E6EB';
    const labels = trendData.value.map((item) => (item.date ? item.date.slice(5) : ''));
    return {
      grid: {
        left: 12,
        right: 20,
        top: 30,
        bottom: 24,
        containLabel: true,
      },
      tooltip: {
        trigger: 'axis',
      },
      legend: {
        show: hasData.value,
        data: ['调用次数', '成功次数', '失败次数'],
        top: 0,
        right: 0,
        icon: 'circle',
        itemWidth: 8,
        itemHeight: 8,
        textStyle: {
          color: axisColor,
          fontSize: 12,
        },
      },
      graphic: hasData.value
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
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: labels,
        axisLabel: {
          color: axisColor,
          fontSize: 11,
        },
        axisLine: {
          lineStyle: {
            color: splitColor,
          },
        },
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          color: axisColor,
        },
        splitLine: {
          lineStyle: {
            color: splitColor,
          },
        },
      },
      series: hasData.value
        ? [
            {
              name: '调用次数',
              type: 'line',
              smooth: true,
              showSymbol: false,
              data: trendData.value.map((item) => Number(item.totalCount || 0)),
              itemStyle: {
                color: '#249EFF',
              },
              areaStyle: {
                opacity: 0.15,
              },
            },
            {
              name: '成功次数',
              type: 'line',
              smooth: true,
              showSymbol: false,
              data: trendData.value.map((item) => Number(item.successCount || 0)),
              itemStyle: {
                color: '#00B42A',
              },
            },
            {
              name: '失败次数',
              type: 'line',
              smooth: true,
              showSymbol: false,
              data: trendData.value.map((item) => Number(item.failedCount || 0)),
              itemStyle: {
                color: '#F53F3F',
              },
            },
          ]
        : [],
    };
  });
</script>
