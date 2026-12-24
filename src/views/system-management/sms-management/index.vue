<template>
  <section class="sms-console">
    <header class="sms-console__head">
      <div>
        <h3>短信中心</h3>
        <span>配置与模板</span>
      </div>
      <SpAButton color="primary" variant="solid" class="sms-console__create" @click="openCreateConfig">
        <template #icon>
          <SpIcon name="PlusOutlined" />
        </template>
        新增短信配置
      </SpAButton>
    </header>
    <nav class="sms-console__tabs" aria-label="短信中心功能">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        :class="['sms-console__tab', { 'is-active': activeKey === tab.key }]"
        :aria-selected="activeKey === tab.key"
        role="tab"
        @click="handleTabChange(tab.key)"
      >
        {{ tab.label }}
      </button>
    </nav>
    <div class="sms-console__body">
      <SmsConfigWorkspace v-if="activeKey === 'configs'" ref="configWorkspaceRef" />
      <div v-else class="sms-console__tab-body">
        <component :is="activeComponent" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
  import { computed, nextTick, ref, watch } from 'vue';
  import { useRoute, useRouter } from 'vue-router';
  import SmsConfigWorkspace from './SmsConfigWorkspace.vue';
  import SmsTemplatesPage from './templates/index.vue';
  import SmsTenantMountsPage from './tenant-mounts/index.vue';

  type SmsTabKey = 'configs' | 'templates' | 'tenant-mounts';
  type RouteTabValue = unknown;

  const smsTabKeys = new Set<SmsTabKey>(['configs', 'templates', 'tenant-mounts']);
  const isSmsTabKey = (value: RouteTabValue): value is SmsTabKey => typeof value === 'string' && smsTabKeys.has(value as SmsTabKey);

  const tabs: { key: SmsTabKey; label: string }[] = [
    { key: 'configs', label: '短信配置' },
    { key: 'templates', label: '短信模板' },
    { key: 'tenant-mounts', label: '租户挂载' },
  ];
  const route = useRoute();
  const router = useRouter();
  const activeKey = ref<SmsTabKey>(isSmsTabKey(route.query.tab) ? route.query.tab : 'configs');
  const configWorkspaceRef = ref<InstanceType<typeof SmsConfigWorkspace>>();
  const tabComponents = {
    'templates': SmsTemplatesPage,
    'tenant-mounts': SmsTenantMountsPage,
  };
  const activeComponent = computed(() => tabComponents[activeKey.value as keyof typeof tabComponents]);

  const handleTabChange = (key: SmsTabKey) => {
    activeKey.value = key;
  };

  watch(activeKey, (key) => {
    router.replace({
      query: {
        ...route.query,
        tab: key,
      },
    });
  });

  watch(
    () => route.query.tab,
    (tab) => {
      const key = isSmsTabKey(tab) ? tab : 'configs';
      if (key !== activeKey.value) {
        activeKey.value = key;
      }
    },
  );

  const openCreateConfig = async () => {
    activeKey.value = 'configs';
    await nextTick();
    configWorkspaceRef.value?.openCreate();
  };
</script>

<style scoped lang="less">
  .sms-console {
    display: flex;
    flex-direction: column;
    height: calc(100vh - var(--sp-navbar-height, 60px) - var(--sp-layout-page-card-offset, 52px));
    min-height: 620px;
    overflow: hidden;
    border: 1px solid var(--sp-color-border-default);
    border-radius: var(--sp-border-radius-large);
    background: var(--sp-color-surface-container);
  }

  .sms-console__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 16px;
    border-bottom: 1px solid var(--sp-color-border-default);
  }

  .sms-console__head h3 {
    margin: 0;
    color: var(--sp-color-text-primary);
    font-size: 15px;
    font-weight: 600;
    line-height: 22px;
  }

  /* 只限定标题列副标题 span：裸 span 会命中「新增短信配置」按钮内的 .anticon 图标，
      display:block + 18px 行高导致图标错位，tertiary 灰色把 solid 主色按钮里的白色图标染暗 */
  .sms-console__head > div > span {
    display: block;
    margin-top: 2px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .sms-console__create {
    height: 29px;
    padding: 0 10px;
    font-size: 12px;
  }

  .sms-console__tabs {
    display: flex;
    gap: 20px;
    padding: 0 16px;
    overflow-x: auto;
    border-bottom: 1px solid var(--sp-color-border-default);
  }

  .sms-console__tab {
    position: relative;
    flex: 0 0 auto;
    padding: 10px 2px 9px;
    border: 0;
    color: var(--sp-color-text-secondary);
    font: inherit;
    font-size: 12px;
    background: transparent;
    cursor: pointer;

    &.is-active {
      color: var(--sp-color-text-brand);
      font-weight: 600;

      &::after {
        position: absolute;
        right: 0;
        bottom: -1px;
        left: 0;
        height: 2px;
        content: '';
        background: var(--sp-color-structure-brand);
      }
    }
  }

  .sms-console__body {
    min-width: 0;
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden;
  }

  .sms-console__tab-body {
    box-sizing: border-box;
    height: 100%;
    padding: 12px 16px 16px;
    overflow: auto;
  }

  @media (max-width: 760px) {
    .sms-console__head {
      align-items: flex-start;
      flex-direction: column;
    }
  }
</style>
