/** 全局组件注册入口：registry 只装配组件库组件，不引入 Apollo 业务组件。 */
import type { Component } from 'vue';
import { configureSpIcon, spaComponents as librarySpaComponents } from '@sparkzxl/ui-components';
import { use } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { BarChart, LineChart, PieChart, RadarChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, LegendComponent, DataZoomComponent, GraphicComponent } from 'echarts/components';
import { appComponents } from './registry/app-components';
import { createSpComponentsPlugin } from './registry/create-sp-components-plugin';
import { spComponents } from './registry/sp-components';

/**
 * 图标字体源：本地化引用（public/icons/iconfont.js，当前为 font_5254457 全量 83 个 symbol）。
 * iconfont.cn 项目瘦身删图标不影响本地引用；更新图标时重新下载覆盖该文件即可。
 */
const ICON_FONT_SRC = '/icons/iconfont.js';

use([
  CanvasRenderer,
  BarChart,
  LineChart,
  PieChart,
  RadarChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  GraphicComponent,
]);

export default createSpComponentsPlugin({
  spaComponents: librarySpaComponents as unknown as Record<string, Component>,
  spComponents,
  appComponents,
  setup: () => {
    configureSpIcon({ iconFontSrc: ICON_FONT_SRC });
  },
});
