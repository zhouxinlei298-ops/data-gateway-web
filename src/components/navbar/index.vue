<template>
  <SpNavBar @toggle-sider="toggleMobileMenu" @go-home="goHome">
    <template #brand>
      <img class="brand-mark" :src="logoUrl" alt="数据网关" width="30" height="30" />
      <span class="brand-name">{{ defaultSettings.title }}</span>
    </template>
    <template #context>
      <TenantContextSwitcher />
    </template>
    <template #center>
      <TopMenu
        :items="topMenuRoutes"
        :active-name="activeTopRoute?.name ? String(activeTopRoute.name) : undefined"
        @select="navigateToTopRoute"
      />
    </template>
    <template #actions>
      <li class="theme-action">
        <SpThemeToggle :theme="theme" @toggle="toggleTheme" />
      </li>
      <li class="message-action">
        <SpATooltip :title="translate('settings.navbar.alerts')">
          <div class="message-box-trigger">
            <SpABadge :count="9" dot>
              <SpAButton v-debounce:click="200" class="nav-btn" color="default" variant="text" :shape="'circle'" @click="setPopoverVisible">
                <SpIcon name="icon-notification" />
              </SpAButton>
            </SpABadge>
          </div>
        </SpATooltip>
        <SpAPopover
          trigger="click"
          :arrow="false"
          :classes="{ root: 'message-popover' }"
          :styles="{ root: { padding: 0, minWidth: '400px' } }"
        >
          <div ref="refBtn" class="ref-btn"></div>
          <template #content>
            <message-box />
          </template>
        </SpAPopover>
      </li>
      <li>
        <SpUserDropdown
          :avatar="userStore.avatar"
          :display-name="displayName"
          :username="userStore.username"
          :show-profile="false"
          @settings="goSettings"
          @logout="handleLogout"
        />
      </li>
    </template>
  </SpNavBar>
</template>

<script lang="ts" setup>
  import logoUrl from '@/assets/icons/logo.svg?url';
  import { computed, ref, watch } from 'vue';
  import { useRouter } from 'vue-router';
  import { SpNavBar, SpIcon, SpThemeToggle, SpUserDropdown } from '@sparkzxl/ui-components';
  import useUser from '@/hooks/user';
  import { translate } from '@/locale';
  import defaultSettings from '@/config/setting.config';
  import { HOME_ROUTE_NAME } from '@/router/constants';
  import { useAppStore, useUserStore } from '@/store';
  import MessageBox from '../message-box/index.vue';
  import TenantContextSwitcher from '../tenant-context-switcher/index.vue';
  import TopMenu from '../top-menu/index.vue';
  import { useNavigation } from '@/hooks/navigation';

  const appStore = useAppStore();
  const userStore = useUserStore();
  const router = useRouter();
  const { logout } = useUser();
  const { topMenuRoutes, activeTopRoute, navigateToTopRoute } = useNavigation();
  const refBtn = ref();

  const displayName = computed(() => userStore.nickname || userStore.name || userStore.username || '用户');

  const theme = computed<'light' | 'dark'>(() => (appStore.theme === 'dark' ? 'dark' : 'light'));

  watch(
    () => appStore.theme,
    (newTheme) => {
      document.documentElement.dataset.theme = newTheme === 'dark' ? 'dark' : 'light';
      document.documentElement.style.colorScheme = newTheme === 'dark' ? 'dark' : 'light';
    },
    { immediate: true },
  );

  const toggleMobileMenu = () => {
    if (!appStore.mobileMenuOpen) {
      appStore.updateSettings({ menuCollapse: false });
    }
    appStore.updateSettings({ mobileMenuOpen: !appStore.mobileMenuOpen });
  };

  const goHome = () => {
    router.push({ name: HOME_ROUTE_NAME });
  };

  const toggleTheme = () => {
    const nextTheme = theme.value === 'dark' ? 'light' : 'dark';
    appStore.toggleTheme(nextTheme === 'dark');
  };

  const setPopoverVisible = () => {
    const event = new MouseEvent('click', {
      view: window,
      bubbles: true,
      cancelable: true,
    });
    refBtn.value.dispatchEvent(event);
  };

  const goSettings = () => {
    void router.push({ name: 'setting' });
  };

  const handleLogout = () => {
    logout();
  };
</script>

<style scoped lang="less">
  @media (max-width: 780px) {
    .theme-action,
    .message-action {
      display: none;
    }
  }
</style>

<style lang="less">
  .ref-btn {
    width: 0;
    height: 0;
  }
</style>
