<template>
  <SpLayout
    class="global-layout"
    :collapsed="collapse"
    :show-sider="renderMenu"
    :show-navbar="navbar"
    :show-tab-bar="appStore.tabBar"
    :show-footer="footer"
    :sider-width="appStore.menuWidth"
    :collapsed-width="appStore.menuCollapsedWidth"
    :navbar-height="appStore.navbarHeight"
    :footer-height="appStore.footerHeight"
    :sider-trigger-height="appStore.siderTriggerHeight"
    :content-padding="appStore.contentPadding"
    :min-width="appStore.layoutMinWidth"
    :page-card-offset="appStore.pageCardOffset"
    :mobile-menu-open="mobileMenuOpen"
    :dark="appStore.theme === 'dark'"
    @update:collapsed="setCollapsed"
  >
    <template #sider="{ collapsed }">
      <SideMenu :routes="sideMenuRoutes" :console-route="activeTopRoute" :collapsed="collapsed" />
    </template>
    <template #navbar>
      <NavBar />
    </template>
    <template #tab-bar>
      <TabBar />
    </template>
    <template #default>
      <PageLayout />
    </template>
    <template #footer>
      <SpFooter :links="footerItems" />
    </template>
  </SpLayout>
</template>

<script lang="ts" setup>
  import { computed, watch } from 'vue';
  import { useRoute, useRouter } from 'vue-router';
  import { SpFooter, SpLayout } from '@sparkzxl/ui-components';
  import defaultSettings from '@/config/setting.config';
  import NavBar from '@/components/navbar/index.vue';
  import SideMenu from '@/components/side-menu/index.vue';
  import TabBar from '@/components/tab-bar/index.vue';
  import usePermission from '@/hooks/permission';
  import { useNavigation } from '@/hooks/navigation';
  import { useAppStore, useUserStore } from '@/store';
  import PageLayout from '@/layout/page-layout.vue';

  // 内容区只有 page-layout 一种布局：卡片 / 无卡片（route.meta.layout === 'baseLayout'）由它按路由 meta 选择。
  const route = useRoute();

  const appStore = useAppStore();
  const userStore = useUserStore();
  const router = useRouter();
  const permission = usePermission();
  const { sideMenuRoutes, activeTopRoute } = useNavigation();
  const navbar = computed(() => appStore.navbar);
  const renderMenu = computed(() => Boolean(appStore.menu && activeTopRoute.value));
  const footer = computed(() => appStore.footer);
  const mobileMenuOpen = computed(() => appStore.mobileMenuOpen === true);
  const collapse = computed(() => appStore.menuCollapse);
  const fullYear = new Date().getFullYear();
  const footerItems = [{ label: `关于 ${defaultSettings.title}` }, { label: '隐私政策' }, { label: `Copyright © sparkzxl ${fullYear}` }];

  const setCollapsed = (val: boolean) => {
    appStore.updateSettings({ menuCollapse: val });
  };

  watch(
    () => route.fullPath,
    () => {
      if (mobileMenuOpen.value) appStore.updateSettings({ mobileMenuOpen: false });
    },
  );

  watch(
    () => userStore.roles,
    (roleValue) => {
      if (roleValue && !permission.accessRouter(route)) router.push({ name: 'notFound' });
    },
  );
</script>

<style scoped lang="less">
  // 内容区统一使用系统页面底色（--sp-color-surface-page），不叠加位图纹理或渐变。
  // 选择器高于组件库默认的 .sp-layout__content .sp-layout__container，避免依赖样式加载顺序。
  .global-layout.sp-layout :deep(.sp-layout__content .sp-layout__container) {
    background-color: var(--sp-color-surface-page);
  }
</style>
