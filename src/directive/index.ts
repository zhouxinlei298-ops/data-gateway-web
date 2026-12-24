import { App } from 'vue';
import { debounceDirective, throttleDirective, lazyLoadDirective } from '@sparkzxl/ui-components';
import permission from './permission';

// 从组件库按需导入通用指令

/**
 * 应用层指令注册
 * - 通用指令从组件库按需导入
 * - 业务指令保留在应用层
 */
export default {
  install(Vue: App) {
    // 从组件库注册的通用指令
    Vue.directive('debounce', debounceDirective);
    Vue.directive('throttle', throttleDirective);
    Vue.directive('lazy-load', lazyLoadDirective);
    Vue.directive('lazy', lazyLoadDirective);

    // 业务指令（保留在应用层）
    Vue.directive('permission', permission);
  },
};
