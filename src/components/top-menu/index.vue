<template>
  <SpTopMenu :items="menuItems" :active-name="activeName" @select="emit('select', $event as unknown as RouteRecordRaw)" />
</template>

<script lang="ts" setup>
  import { computed } from 'vue';
  import type { RouteRecordRaw } from 'vue-router';
  import { SpTopMenu, type SpMenuItem } from '@sparkzxl/ui-components';

  defineOptions({ name: 'TopMenu' });

  const props = withDefaults(
    defineProps<{
      items?: RouteRecordRaw[];
      activeName?: string;
    }>(),
    {
      items: () => [],
      activeName: undefined,
    },
  );

  const emit = defineEmits<{
    select: [item: RouteRecordRaw];
  }>();

  const menuItems = computed(() => props.items as unknown as SpMenuItem[]);
</script>

<style scoped lang="less">
  /* 顶栏菜单图标与文案间隙：组件 gap 6px 之外，antdv 菜单 title-content 自带 10px margin-inline-start，
      视觉间隙被叠加到 16px；此处归零，保留组件自身的 6px 布局间距 */
  :deep(.sp-top-menu .ant-menu-submenu-title .ant-menu-title-content),
  :deep(.sp-top-menu .ant-menu-item .ant-menu-title-content) {
    margin-inline-start: 0;
  }
</style>
