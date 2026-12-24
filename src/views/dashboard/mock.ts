import Mock from 'mockjs';
import qs from 'query-string';
import dayjs from 'dayjs';
import { GetParams } from '@/types/global';
import setupMock, { successResponseWrap } from '@/utils/setup-mock';

const textList = [
  {
    key: 1,
    clickNumber: '346.3w+',
    title: '经济日报：财政政策要精准提升…',
    increases: 35,
  },
  {
    key: 2,
    clickNumber: '324.2w+',
    title: '双12遇冷，消费者厌倦了电商平…',
    increases: 22,
  },
  {
    key: 3,
    clickNumber: '318.9w+',
    title: '致敬坚守战“疫”一线的社区工作…',
    increases: 9,
  },
  {
    key: 4,
    clickNumber: '257.9w+',
    title: '普高还是职高？家长们陷入选择…',
    increases: 17,
  },
  {
    key: 5,
    clickNumber: '124.2w+',
    title: '人民快评：没想到“浓眉大眼”的…',
    increases: 37,
  },
];
const imageList = [
  {
    key: 1,
    clickNumber: '15.3w+',
    title: '杨涛接替陆慷出任外交部美大司…',
    increases: 15,
  },
  {
    key: 2,
    clickNumber: '12.2w+',
    title: '图集：龙卷风袭击美国多州房屋…',
    increases: 26,
  },
  {
    key: 3,
    clickNumber: '18.9w+',
    title: '52岁大姐贴钱照顾自闭症儿童八…',
    increases: 9,
  },
  {
    key: 4,
    clickNumber: '7.9w+',
    title: '杭州一家三口公园宿营取暖中毒',
    increases: 0,
  },
  {
    key: 5,
    clickNumber: '5.2w+',
    title: '派出所副所长威胁市民？警方调…',
    increases: 4,
  },
];
const videoList = [
  {
    key: 1,
    clickNumber: '367.6w+',
    title: '这是今日10点的南京',
    increases: 5,
  },
  {
    key: 2,
    clickNumber: '352.2w+',
    title: '立陶宛不断挑衅致经济受损民众…',
    increases: 17,
  },
  {
    key: 3,
    clickNumber: '348.9w+',
    title: '韩国艺人刘在石确诊新冠',
    increases: 30,
  },
  {
    key: 4,
    clickNumber: '346.3w+',
    title: '关于北京冬奥会，文在寅表态',
    increases: 12,
  },
  {
    key: 5,
    clickNumber: '271.2w+',
    title: '95后现役军人荣立一等功',
    increases: 2,
  },
];
setupMock({
  setup() {
    Mock.mock(new RegExp('/admin/workspace/count'), () => {
      return successResponseWrap({
        apiModelCount: 12,
        appCount: 8,
        apiCount: 36,
        taskCount: 18,
      });
    });
    Mock.mock(new RegExp('/admin/workspace/transform-task/month-stats'), () => {
      const monthTaskStats = [
        {
          code: 'sync-order',
          name: '订单同步',
          totalCount: 1280,
          successCount: 1218,
          failedCount: 62,
          avgDuration: 46,
          maxDuration: 318,
          minDuration: 12,
          successRate: 95.16,
        },
        {
          code: 'push-stock',
          name: '库存推送',
          totalCount: 936,
          successCount: 912,
          failedCount: 24,
          avgDuration: 38,
          maxDuration: 205,
          minDuration: 9,
          successRate: 97.44,
        },
        {
          code: 'clean-customer',
          name: '客户清洗',
          totalCount: 642,
          successCount: 608,
          failedCount: 34,
          avgDuration: 73,
          maxDuration: 426,
          minDuration: 21,
          successRate: 94.7,
        },
      ];
      const monthAppStats = [
        {
          code: 'order-center',
          name: '订单中心',
          totalCount: 820,
          successCount: 790,
          failedCount: 30,
          avgDuration: 46,
          maxDuration: 286,
          minDuration: 12,
          successRate: 96.34,
        },
        {
          code: 'stock-system',
          name: '库存系统',
          totalCount: 520,
          successCount: 500,
          failedCount: 20,
          avgDuration: 38,
          maxDuration: 205,
          minDuration: 9,
          successRate: 96.15,
        },
        {
          code: 'customer-platform',
          name: '客户平台',
          totalCount: 420,
          successCount: 402,
          failedCount: 18,
          avgDuration: 57,
          maxDuration: 260,
          minDuration: 15,
          successRate: 95.71,
        },
        {
          code: 'member-system',
          name: '会员系统',
          totalCount: 280,
          successCount: 268,
          failedCount: 12,
          avgDuration: 41,
          maxDuration: 188,
          minDuration: 10,
          successRate: 95.71,
        },
        {
          code: 'address-center',
          name: '地址中心',
          totalCount: 210,
          successCount: 200,
          failedCount: 10,
          avgDuration: 52,
          maxDuration: 221,
          minDuration: 16,
          successRate: 95.24,
        },
        {
          code: 'points-platform',
          name: '积分平台',
          totalCount: 180,
          successCount: 172,
          failedCount: 8,
          avgDuration: 44,
          maxDuration: 176,
          minDuration: 13,
          successRate: 95.56,
        },
        {
          code: 'invoice-system',
          name: '发票系统',
          totalCount: 130,
          successCount: 124,
          failedCount: 6,
          avgDuration: 63,
          maxDuration: 246,
          minDuration: 18,
          successRate: 95.38,
        },
        {
          code: 'price-center',
          name: '价格中心',
          totalCount: 100,
          successCount: 95,
          failedCount: 5,
          avgDuration: 29,
          maxDuration: 120,
          minDuration: 8,
          successRate: 95,
        },
        {
          code: 'product-center',
          name: '商品中心',
          totalCount: 80,
          successCount: 76,
          failedCount: 4,
          avgDuration: 34,
          maxDuration: 140,
          minDuration: 9,
          successRate: 95,
        },
        {
          code: 'store-system',
          name: '门店系统',
          totalCount: 60,
          successCount: 57,
          failedCount: 3,
          avgDuration: 31,
          maxDuration: 118,
          minDuration: 7,
          successRate: 95,
        },
        {
          code: 'other',
          name: '其他',
          totalCount: 58,
          successCount: 54,
          failedCount: 4,
          avgDuration: 48,
          maxDuration: 192,
          minDuration: 11,
          successRate: 93.1,
        },
      ];
      return successResponseWrap({
        monthTotalCount: 2858,
        monthSuccessCount: 2738,
        monthFailedCount: 120,
        monthAvgDuration: 51,
        monthMaxDuration: 426,
        monthMinDuration: 9,
        monthSuccessRate: 95.8,
        monthTaskStats,
        monthAppStats,
      });
    });
    Mock.mock(new RegExp('/api/content-data'), () => {
      const presetData = [58, 81, 53, 90, 64, 88, 49, 79];
      const getLineData = () => {
        const count = 8;
        return new Array(count).fill(0).map((el, idx) => ({
          x: dayjs()
            .day(idx - 2)
            .format('YYYY-MM-DD'),
          y: presetData[idx],
        }));
      };
      return successResponseWrap([...getLineData()]);
    });
    Mock.mock(new RegExp('/api/popular/list'), (params: GetParams) => {
      const { type = 'text' } = qs.parseUrl(params.url).query;
      if (type === 'image') {
        return successResponseWrap([...videoList]);
      }
      if (type === 'video') {
        return successResponseWrap([...imageList]);
      }
      return successResponseWrap([...textList]);
    });
  },
});
