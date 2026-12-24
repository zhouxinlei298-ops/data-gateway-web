<template>
  <SpMenuContext :name="name" :icon="icon" :icon-type="iconType" :collapsed="collapsed" />
</template>

<script lang="ts" setup>
  import { computed } from 'vue';
  import type { RouteRecordRaw } from 'vue-router';
  import { SpMenuContext } from '@sparkzxl/ui-components';
  import { translate } from '@/locale';

  defineOptions({ name: 'MenuContext' });

  const props = withDefaults(
    defineProps<{
      route?: RouteRecordRaw;
      collapsed?: boolean;
    }>(),
    {
      route: undefined,
      collapsed: false,
    },
  );

  const name = computed(() => {
    const locale = (props.route?.meta?.locale || '') as string;
    return locale ? translate(locale) : '';
  });
  const icon = computed(() => (props.route?.meta?.icon || '') as string);
  const iconType = computed(() => (props.route?.meta?.iconType || 'iconfont') as string);
</script>
