export interface TabRoute {
  /** 去重键（不含 query）：同页面新参数覆盖原页签，不开新签 */
  path: string;
  /** 导航键（含 query，取该页面最近一次访问的参数） */
  fullPath: string;
  /** 路由 name，用于固定页签（欢迎页）判断 */
  name: string;
  /** 原始 meta.locale（i18n key 或裸中文），由组件翻译后展示 */
  title: string;
  icon?: string;
  iconType?: string;
}

export interface TabBarState {
  tabList: TabRoute[];
}
