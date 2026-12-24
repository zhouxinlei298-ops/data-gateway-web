import { defineStore } from 'pinia';
import type { RouteLocationNormalized } from 'vue-router';
import { DEFAULT_ROUTE_NAME, HOME_ROUTE_NAME } from '@/router/constants';
import type { TabBarState, TabRoute } from './types';

const HOME_TAB: TabRoute = {
  path: '/welcome',
  fullPath: '/welcome',
  name: HOME_ROUTE_NAME,
  title: 'menu.welcome',
  icon: 'icon-home',
  iconType: 'iconfont',
};

const isHome = (name: string) => name === HOME_ROUTE_NAME;

const useTabBarStore = defineStore('tabBar', {
  state: (): TabBarState => ({
    tabList: [HOME_TAB],
  }),

  getters: {
    getTabList: (state) => state.tabList,
  },

  actions: {
    // 由 router.afterEach 调用，记录已访问页面；欢迎页常驻，无需重复添加
    addTab(to: RouteLocationNormalized) {
      if (!to.name || isHome(String(to.name))) return;
      const record = to.matched[to.matched.length - 1];
      const meta = record?.meta ?? {};
      // 叶子路由多数未配置 icon，沿 matched 向上继承（跳过布局根路由）
      const iconRecord = [...to.matched]
        .reverse()
        .find((item) => item.name !== undefined && String(item.name) !== DEFAULT_ROUTE_NAME && item.meta?.icon);
      const tab: TabRoute = {
        path: to.path,
        fullPath: to.fullPath,
        name: String(to.name),
        title: (meta.locale as string) || String(to.name),
        ...(iconRecord
          ? {
              icon: String(iconRecord.meta?.icon),
              iconType: (iconRecord.meta?.iconType as string) || 'iconfont',
            }
          : {}),
      };
      // path 去重：同页面带新参数访问时原地覆盖（保持页签位置），不开新签
      const target = this.tabList.find((item) => item.path === tab.path);
      if (target) {
        Object.assign(target, tab);
        return;
      }
      this.tabList.push(tab);
    },

    removeTab(fullPath: string) {
      this.tabList = this.tabList.filter((tab) => tab.fullPath !== fullPath || isHome(tab.name));
    },

    removeOther(fullPath: string) {
      this.tabList = this.tabList.filter((tab) => isHome(tab.name) || tab.fullPath === fullPath);
    },

    removeLeft(fullPath: string) {
      const index = this.tabList.findIndex((tab) => tab.fullPath === fullPath);
      if (index < 0) return;
      this.tabList = this.tabList.filter((tab, position) => isHome(tab.name) || position >= index);
    },

    removeRight(fullPath: string) {
      const index = this.tabList.findIndex((tab) => tab.fullPath === fullPath);
      if (index < 0) return;
      this.tabList = this.tabList.filter((tab, position) => isHome(tab.name) || position <= index);
    },

    removeAll() {
      this.tabList = [HOME_TAB];
    },
  },
});

export default useTabBarStore;
