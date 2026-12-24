<template>
  <SpSideMenu
    :routes="menuItems"
    :collapsed="collapsed"
    :menu-item-height="appStore.menuItemHeight"
    :selected-key="selectedKey"
    @select="handleSelect"
  >
    <template #context="{ collapsed: contextCollapsed }">
      <MenuContext :route="consoleRoute" :collapsed="contextCollapsed" />
    </template>
  </SpSideMenu>
</template>

<script lang="ts" setup>
  import { computed } from 'vue';
  import type { RouteRecordRaw } from 'vue-router';
  import { useRoute, useRouter } from 'vue-router';
  import { SpSideMenu, type SpMenuItem } from '@sparkzxl/ui-components';
  import MenuContext from '@/components/menu-context/index.vue';
  import { useAppStore } from '@/store';
  defineOptions({ name: 'SideMenu' });

  const props = withDefaults(
    defineProps<{
      routes: RouteRecordRaw[];
      consoleRoute?: RouteRecordRaw;
      collapsed?: boolean;
    }>(),
    {
      consoleRoute: undefined,
      collapsed: false,
    },
  );

  const appStore = useAppStore();
  const route = useRoute();
  const router = useRouter();
  const menuItems = computed(() => props.routes as unknown as SpMenuItem[]);

  const selectedKey = computed(() => {
    const targetRoute = route.matched[route.matched.length - 1];
    return targetRoute?.name !== undefined && targetRoute.meta.hideInMenu !== true ? String(targetRoute.name) : undefined;
  });

  const handleSelect = (item: SpMenuItem) => {
    if (item.name !== undefined) router.push({ name: item.name });
  };
</script>
