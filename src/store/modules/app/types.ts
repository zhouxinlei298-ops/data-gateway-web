import type { SpTabBarVariant } from '@sparkzxl/ui-components';

export interface AppState {
  theme: string;
  /** 主题来源：system 跟随系统，light/dark 为用户显式选择 */
  themeMode: 'light' | 'dark' | 'system';
  colorWeek: boolean;
  navbar: boolean;
  tabBar: boolean;
  menu: boolean;
  menuCollapse: boolean;
  footer: boolean;
  menuWidth: number;
  /** 侧边栏折叠后的宽度（px） */
  menuCollapsedWidth: number;
  /** 侧边菜单项高度（px） */
  menuItemHeight: number;
  /** 顶部导航高度覆盖值，支持 px 数字或 CSS 尺寸表达式；缺省时消费 --sp-navbar-height */
  navbarHeight?: number | string;
  /** 页脚高度，支持 px 数字或 CSS 尺寸表达式 */
  footerHeight: number | string;
  /** 页签条高度（px） */
  tabBarHeight: number;
  /** 单个页签高度（px） */
  tabItemHeight: number;
  /** 页签视觉形态：保持与 Apollo 一致的梯形默认形态 */
  tabBarVariant: SpTabBarVariant;
  /** 侧边栏底部折叠触发器高度（px） */
  siderTriggerHeight: number;
  /** 内容区留白（px） */
  contentPadding: number;
  /** 布局最小宽度（px），低于它整体横向滚动 */
  layoutMinWidth: number;
  /** 页面卡片最小高度补偿（px） */
  pageCardOffset: number;
  /** 移动端菜单抽屉状态；路由变化时由布局统一关闭 */
  mobileMenuOpen: boolean;
  globalSettings: boolean;
  tenantSettings: boolean;
  [key: string]: unknown;
}
