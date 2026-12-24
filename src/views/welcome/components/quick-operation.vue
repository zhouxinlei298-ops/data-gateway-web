<template>
  <SpACard
    :title="translate('workplace.quick.operation')"
    :styles="{
      root: { height: '100%' },
      header: { paddingBottom: '0', border: 0 },
      body: {
        padding: '10px 20px 0 20px',
      },
    }"
  >
    <template #extra>
      <SpATypographyLink>{{ translate('workplace.quickOperation.setup') }}</SpATypographyLink>
    </template>
    <SpARow :gutter="8" style="padding-top: 25px">
      <SpACol v-for="link in links" :key="link" :span="8" class="wrapper" @click="jumpRoute(link.url)">
        <div class="icon">
          <SpIcon :icon="link.icon" :size="20" />
        </div>
        <SpATypographyParagraph class="text">
          {{ translate(link.text) }}
        </SpATypographyParagraph>
      </SpACol>
    </SpARow>
    <SpADivider class="split-line" style="margin: 0" />
  </SpACard>
</template>

<script setup lang="ts">
  import { useRouter } from 'vue-router';
  import { translate } from '@/locale';

  const links: any = [
    {
      text: 'menu.application_management',
      icon: 'icon-application-management',
      url: 'ApplicationManagement',
    },
    {
      text: 'menu.api_management.api_model_manage',
      icon: 'icon-model-manager',
      url: 'ModelManagement',
    },
    {
      text: 'menu.api_management',
      icon: 'icon-api-management',
      url: 'ApiManagement',
    },
    {
      text: 'menu.task_management',
      icon: 'icon-task',
      url: 'TaskList',
    },
    {
      text: 'menu.task_management.task_instance_list',
      icon: 'icon-task-instance',
      url: 'TaskInstanceList',
    },
    { text: 'menu.system_management', icon: 'icon-setting', url: 'DictManagement' },
  ];

  const router = useRouter();
  const jumpRoute = (url: string) => {
    router.push({
      name: url,
    });
  };
</script>

<style scoped lang="less">
  .wrapper {
    margin-bottom: 8px;
    text-align: center;
    cursor: pointer;

    &:last-child .text {
      margin-bottom: 0;
    }

    &:hover {
      .icon {
        color: var(--sp-primary-6);
        background-color: rgb(var(--sp-primary-1));
      }

      .text {
        color: var(--sp-primary-6);
      }
    }
  }

  .icon {
    display: inline-block;
    width: 32px;
    height: 32px;
    margin-bottom: 4px;
    color: var(--sp-color-text-primary);
    line-height: 32px;
    font-size: 16px;
    text-align: center;
    background-color: var(--sp-color-surface-elevated);
    border-radius: 4px;
  }

  .text {
    color: var(--sp-color-text-primary);
    font-size: 12px;
    text-align: center;
  }
</style>
