import { setI18nTranslate, translate } from '@sparkzxl/ui-components';
import i18nInstance from './i18n';

// 设置 ui-components 全局翻译函数
setI18nTranslate((key) => i18nInstance.global.t(key));

// 导出 i18n 实例和配置
export { LOCALE_OPTIONS } from './i18n';

// 导出 translate 工具函数
export { translate };

export default i18nInstance;
