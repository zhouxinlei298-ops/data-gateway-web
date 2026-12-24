<template>
  <SpASpin :spinning="false" style="width: 100%">
    <SpACard :styles="{ header: { paddingBottom: '0', border: 0 }, body: { padding: '10px 20px 0 20px' } }">
      <template #title>
        {{ translate('workplace.monthAppPercent') }}
      </template>
      <SpChart height="310px" :option="chartOption" />
    </SpACard>
  </SpASpin>
</template>

<script setup lang="ts">
  import useChartOption from '@/hooks/chart-option';
  import { translate } from '@/locale';

  interface DailyStatsDimension {
    name?: string;
    totalCount?: number;
  }

  interface Props {
    value?: {
      monthAppStats?: DailyStatsDimension[];
      monthTotalCount?: number;
    };
  }

  const props = withDefaults(defineProps<Props>(), {
    value: () => ({}),
  });

  const appStats = computed(() => props.value?.monthAppStats || []);
  const totalCount = computed(() => Number(props.value?.monthTotalCount || 0));

  const { chartOption } = useChartOption((isDark) => {
    const axisColor = isDark ? 'rgba(255, 255, 255, 0.7)' : '#4E5969';
    const data = appStats.value.map((item) => ({
      name: item.name || '未命名应用',
      value: Number(item.totalCount || 0),
    }));
    return {
      legend: {
        show: appStats.value.length > 0,
        orient: 'horizontal',
        left: 'center',
        bottom: 0,
        icon: 'circle',
        itemWidth: 8,
        itemHeight: 8,
        itemGap: 12,
        textStyle: {
          color: axisColor,
          fontSize: 12,
        },
      },
      tooltip: {
        show: true,
        trigger: 'item',
      },
      graphic: appStats.value.length
        ? [
            {
              type: 'text',
              left: 'center',
              top: '40%',
              style: {
                text: translate('workplace.monthTotal'),
                textAlign: 'center',
                fill: axisColor,
                fontSize: 14,
              },
            },
            {
              type: 'text',
              left: 'center',
              top: '50%',
              style: {
                text: totalCount.value.toLocaleString(),
                textAlign: 'center',
                fill: isDark ? '#ffffffb3' : '#1D2129',
                fontSize: 18,
                fontWeight: 500,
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
          radius: ['42%', '60%'],
          center: ['50%', '40%'],
          label: {
            formatter: '{d}%',
            fontSize: 13,
            color: axisColor,
          },
          labelLine: {
            length: 12,
            length2: 10,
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
