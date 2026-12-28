import { ref } from 'vue';
import type { MappingModeId, WindowView } from './window-data';

/** 页面唯一的产品窗口状态。各板块只切换它的视图，不再创建第二个窗口。 */
export const landingWindowView = ref<WindowView>('apps');
export const landingMappingMode = ref<MappingModeId>('source');

export function setLandingWindowView(view: WindowView) {
  landingWindowView.value = view;
}

export function setLandingMappingMode(mode: MappingModeId) {
  landingMappingMode.value = mode;
}
