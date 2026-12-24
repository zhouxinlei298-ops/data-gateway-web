 import globalComponents from '@/components';
  import dayjs from 'dayjs';
 import Antd from 'antdv-next';
  import 'dayjs/locale/zh-cn';
import { createApp } from 'vue';
import App from './App.vue';
import directive from './directive';
import i18n from './locale';
import router from './router';
import store from './store';
import defaultSettings from '@/config/setting.config';
import { initializeHttpClient } from './components/http-client';
import 'antdv-next/dist/reset.css';
import '@sparkzxl/design-tokens/tokens.css';
// 自定义样式
import '@/assets/style/index.less';
import 'virtual:svg-icons-register';
 import '@sparkzxl/ui-components/dist/style.css';

  dayjs.locale('zh-cn');

// 性能监控 (仅在非开发环境启用)
if (import.meta.env.PROD) {
  import('@/utils/performance').then(({ initPerformanceMonitoring }) => {
    initPerformanceMonitoring({
      autoReport: false, // 生产环境可通过环境变量控制是否上报
    });
  });
}

// 初始化请求模块配置
initializeHttpClient(router);

const app = createApp(App);

app.use(Antd);

app.use(store);
app.use(i18n);
app.use(globalComponents, { router });
app.use(router);
app.use(directive);
app.mount('#app');
