<template>
  <SpACol class="banner">
    <SpACol :span="24">
      <SpATypographyTitle :heading="5" style="margin-top: 0">{{ timeFix() }}！ {{ userInfo.name }}，{{ welcomeText }}</SpATypographyTitle>
    </SpACol>
    <SpADivider class="panel-border" />
  </SpACol>
</template>

<script setup lang="ts">
  import { useUserStore } from '@/store';
  import { timeFix, welcome } from '@/utils/util';

  const userStore = useUserStore();
  const userInfo = computed(() => {
    return {
      name: userStore.name,
    };
  });
  const welcomeText = welcome();
</script>

<style scoped lang="less">
  .banner {
    width: 100%;
    padding: 20px 20px 0 20px;
    background-color: var(--sp-color-surface-container);
    border-radius: 4px 4px 0 0;
  }
</style>
