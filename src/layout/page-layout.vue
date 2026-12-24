<template>
  <router-view v-slot="{ Component, route }">
    <SpPageCard
      class="layout-card-auto"
      :title="t((route.meta.locale as string) || '')"
      :height="route.meta.autoHeight ? 'auto' : 'fixed'"
      :variant="route.meta.layout === 'baseLayout' ? 'plain' : 'card'"
    >
      <component :is="Component" :key="route.path" />
    </SpPageCard>
  </router-view>
</template>

<script lang="ts" setup>
  // route 取自 router-view 的 v-slot 插槽参数，页面级 layout / autoHeight opt-in 直接读 meta。
  import { useI18n } from 'vue-i18n';
  import { SpPageCard } from '@sparkzxl/ui-components';

  const { t } = useI18n();
</script>
