<template>
  <SpACard :title="translate('workplace.recently.visited')" :styles="{ header: { paddingBottom: '0' }, body: { paddingTop: '26px' } }">
    <div style="margin-bottom: -1rem">
      <SpARow :gutter="8">
        <SpACol v-for="link in links" :key="link.text" :span="8" class="wrapper">
          <div class="icon">
            <SpIcon :icon="link.icon" :size="20" />
          </div>
          <SpATypographyParagraph class="text">
            {{ translate(link.text) }}
          </SpATypographyParagraph>
        </SpACol>
      </SpARow>
    </div>
  </SpACard>
</template>

<script setup lang="ts">
  import { translate } from '@/locale';

  const links = [
    {
      text: 'workplace.contentManagement',
      icon: 'icon-storage',
    },
    {
      text: 'workplace.contentStatistical',
      icon: 'icon-file',
    },
    {
      text: 'workplace.advanced',
      icon: 'icon-settings',
    },
  ];
</script>

<style lang="less" scoped></style>
