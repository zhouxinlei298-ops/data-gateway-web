import localeMessageBox from '@/components/message-box/locale/zh-CN';
import localeLogin from '@/views/login/locale/zh-CN';

import localeDashboard from '@/views/dashboard/locale/zh-CN';
import localeWelcome from '@/views/welcome/locale/zh-CN';
/** simple */

import locale403 from '@/views/exception/403/locale/zh-CN';
import locale404 from '@/views/exception/404/locale/zh-CN';
import locale500 from '@/views/exception/500/locale/zh-CN';

import localeUserSetting from '@/views/user/setting/locale/zh-CN';
/** simple end */
import localeSettings from './zh-CN/settings';
import localeTenantSetting from './zh-CN/tenant-setting';
import localeRouter from './zh-CN/router';

export default {
  'menu.home': '首页',
  'menu.welcome': '欢迎页',
  'menu.dashboard': '仪表盘',
  'menu.list': '列表页',
  'menu.result': '结果页',
  'menu.exception': '异常页',
  'menu.form': '表单页',
  'menu.user': '个人中心',
  'navbar.docs': '文档中心',
  'navbar.action.locale': '切换为中文',
  'tabBar.refresh': '刷新当前',
  'tabBar.closeOthers': '关闭其他',
  'tabBar.closeLeft': '关闭左侧',
  'tabBar.closeRight': '关闭右侧',
  'tabBar.closeAll': '关闭全部',
  ...localeSettings,
  ...localeTenantSetting,
  ...localeMessageBox,
  ...localeLogin,
  ...localeDashboard,
  ...localeWelcome,
  /** simple */
  ...locale403,
  ...locale404,
  ...locale500,
  ...localeUserSetting,
  /** simple end */
  ...localeRouter,
};
