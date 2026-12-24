import localeMessageBox from '@/components/message-box/locale/en-US';
import localeLogin from '@/views/login/locale/en-US';

import localeDashboard from '@/views/dashboard/locale/en-US';
import localeWelcome from '@/views/welcome/locale/en-US';
/** simple */
import locale403 from '@/views/exception/403/locale/en-US';
import locale404 from '@/views/exception/404/locale/en-US';
import locale500 from '@/views/exception/500/locale/en-US';

import localeUserSetting from '@/views/user/setting/locale/en-US';
/** simple end */
import localeSettings from './en-US/settings';
import localeRouter from './en-US/router';

export default {
  'menu.home': 'Home',
  'menu.welcome': 'Welcome',
  'menu.dashboard': 'Dashboard',
  'menu.list': 'List',
  'menu.result': 'Result',
  'menu.exception': 'Exception',
  'menu.form': 'Form',
  'menu.user': 'User Center',
  'navbar.docs': 'Docs',
  'navbar.action.locale': 'Switch to English',
  'tabBar.refresh': 'Refresh',
  'tabBar.closeOthers': 'Close Others',
  'tabBar.closeLeft': 'Close Left',
  'tabBar.closeRight': 'Close Right',
  'tabBar.closeAll': 'Close All',
  ...localeSettings,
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
