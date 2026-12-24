<template>
  <SpTabBar
    :tabs="tabs"
    :quick-items="quickItems"
    :active-path="route.path"
    :active-full-path="route.fullPath"
    :home-name="HOME_ROUTE_NAME"
    :tab-bar-height="appStore.tabBarHeight"
    :tab-item-height="appStore.tabItemHeight"
    :content-padding="appStore.contentPadding"
    :variant="appStore.tabBarVariant"
    @select="selectTab"
    @close="closeTab"
    @refresh="refresh"
    @close-others="closeOthers"
    @close-left="closeLeft"
    @close-right="closeRight"
    @close-all="closeAll"
    @quick-select="quickSelect"
  />
</template>

<script lang="ts" setup>
  import { computed } from 'vue';
  import { useRoute, useRouter } from 'vue-router';
  import { SpTabBar, type SpTabItem, type SpTabQuickItem } from '@sparkzxl/ui-components';
  import { HOME_ROUTE_NAME, REDIRECT_ROUTE_NAME } from '@/router/constants';
  import { useAppStore, useTabBarStore } from '@/store';
  import { useNavigation } from '@/hooks/navigation';

  defineOptions({ name: 'TabBar' });

  const route = useRoute();
  const router = useRouter();
  const appStore = useAppStore();
  const tabBarStore = useTabBarStore();
  const { topMenuRoutes, navigateToTopRoute } = useNavigation();

  const tabs = computed<SpTabItem[]>(() =>
    tabBarStore.getTabList.map((tab) => ({
      name: tab.name,
      path: tab.path,
      fullPath: tab.fullPath,
      title: tab.title,
      icon: tab.icon,
      iconType: tab.iconType,
    })),
  );

  const quickItems = computed<SpTabQuickItem[]>(() =>
    topMenuRoutes.value.map((group) => ({
      name: String(group.name),
      locale: String(group.meta?.locale ?? ''),
      icon: group.meta?.icon ? String(group.meta.icon) : undefined,
      iconType: group.meta?.iconType ? String(group.meta.iconType) : 'iconfont',
      group,
    })),
  );

  const selectTab = (tab: SpTabItem) => {
    if (tab.fullPath !== route.fullPath) router.push(tab.fullPath);
  };

  const ensureCurrentTab = (fallback: SpTabItem) => {
    if (!tabBarStore.getTabList.some((item) => item.path === route.path)) router.push(fallback.fullPath);
  };

  const closeTab = (tab: SpTabItem) => {
    const isCurrent = tab.path === route.path;
    tabBarStore.removeTab(tab.fullPath);
    if (isCurrent) router.push(tabBarStore.getTabList[tabBarStore.getTabList.length - 1]?.fullPath ?? '/welcome');
  };

  const closeOthers = (tab: SpTabItem) => {
    tabBarStore.removeOther(tab.fullPath);
    ensureCurrentTab(tab);
  };

  const closeLeft = (tab: SpTabItem) => {
    tabBarStore.removeLeft(tab.fullPath);
    ensureCurrentTab(tab);
  };

  const closeRight = (tab: SpTabItem) => {
    tabBarStore.removeRight(tab.fullPath);
    ensureCurrentTab(tab);
  };

  const closeAll = () => {
    tabBarStore.removeAll();
    if (route.path !== '/welcome') router.push({ name: HOME_ROUTE_NAME });
  };

  const refresh = () => {
    if (route.name === REDIRECT_ROUTE_NAME) return;
    router.push(`/redirect${route.fullPath}`);
  };

  const quickSelect = (item: SpTabQuickItem) => {
    if (item.group) navigateToTopRoute(item.group as Parameters<typeof navigateToTopRoute>[0]);
  };
</script>
