<template>
  <SpAConfigProvider :locale="locale" :theme="antdThemeConfig">
    <theme-token-bridge :tokens="activeTokenOverrides" />
    <router-view></router-view>
    <global-setting />
  </SpAConfigProvider>
</template>

<script lang="ts" setup>
  // 走物理路径：运行时别名 /^antdv-next\// 指向包内文件后，exports 映射的 locale 子路径无法再解析（与 spark-user-web 一致）。
  import enUS from 'antdv-next/dist/locale/en_US';
  import zhCN from 'antdv-next/dist/locale/zh_CN';
  import { theme as antdTheme } from 'antdv-next';
  import { antdvThemeFromContract, defaultTokenContract, mergeTokenContract, resolveTokenValues } from '@sparkzxl/design-tokens';
  import type { ThemeName, TokenOverride } from '@sparkzxl/design-tokens';
  import type { Locale } from 'antdv-next/locale';
  import GlobalSetting from '@/components/global-setting/index.vue';
  import ThemeTokenBridge from '@/components/theme-token-bridge/index.vue';
  import themeOverride from '@/config/theme-override.json';
  import { useSystemTheme } from '@/hooks/auto-theme';
  import useLocale from '@/hooks/locale';
  import { useAppStore } from '@/store';

  defineComponent({
    ThemeTokenBridge,
    GlobalSetting,
  });
  const { currentLocale } = useLocale();
  const appStore = useAppStore();
  useSystemTheme();

  const tokenContract = computed(() => mergeTokenContract(defaultTokenContract, themeOverride as TokenOverride));
  const tokenTheme = computed<ThemeName>(() => (appStore.theme === 'dark' ? 'dark' : 'light'));
  const activeTokenValues = computed(() => resolveTokenValues(tokenContract.value, tokenTheme.value));
  const activeTokenOverrides = computed<Record<string, string>>(() => (themeOverride as TokenOverride)[tokenTheme.value] ?? {});

  const antdThemeConfig = computed(() => ({
    ...antdvThemeFromContract(activeTokenValues.value, {
      components: { Card: { boxShadow: 'none' } },
      extraToken: { wireframe: true },
    }),
    algorithm: appStore.theme === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
  }));

  const locale = computed<Locale>(() => {
    switch (currentLocale.value) {
      case 'zh-CN':
        return zhCN;
      case 'en-US':
        return enUS;
      default:
        return enUS;
    }
  });
</script>
