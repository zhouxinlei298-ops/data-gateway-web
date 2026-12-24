<template>
  <div class="container">
    <SpARow style="margin-bottom: 16px">
      <SpACol :span="24">
        <UserPanel :data="userStore" />
      </SpACol>
    </SpARow>
    <SpARow class="wrapper">
      <SpACol :span="24">
        <SpATabs v-model:active-key="activeKey" type="card" :items="settingTabs">
          <template #contentRender="{ item }">
            <BasicInformation v-if="item.key === '1'" :data="userStore" />
            <SecuritySettings v-else-if="item.key === '2'" :data="userStore" />
            <Certification v-else-if="item.key === '3'" :data="userStore" />
          </template>
        </SpATabs>
      </SpACol>
    </SpARow>
  </div>
</template>

<script lang="ts" setup>
  import { useUserStore } from '@/store';
  import UserPanel from './components/user-panel.vue';
  import BasicInformation from './components/basic-information.vue';
  import SecuritySettings from './components/security-settings.vue';
  import Certification from './components/certification.vue';
  import { translate } from '@/locale';

  defineComponent({ UserPanel, BasicInformation, SecuritySettings, Certification });
  const userStore = useUserStore();
  const activeKey = ref('1');
  const settingTabs = computed(() => {
    const tabs = [
      { key: '1', label: translate('userSetting.tab.basicInformation') },
      { key: '2', label: translate('userSetting.tab.securitySettings') },
    ];

    if (userStore.userType === 'enterprise') {
      tabs.push({ key: '3', label: translate('userSetting.tab.certification') });
    }

    return tabs;
  });
</script>

<style scoped lang="less">
  .container {
    padding: 0 20px 20px 20px;
  }

  .wrapper {
    padding: 20px 0 0 20px;
    min-height: 580px;
    background-color: var(--sp-color-surface-container);
    border-radius: 4px;
  }
</style>
