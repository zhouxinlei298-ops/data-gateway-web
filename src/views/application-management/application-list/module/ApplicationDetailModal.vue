<template>
  <SpAModal
    v-model:open="modalVisible"
    :width="modalWidth"
    title-align="start"
    title="应用详情"
    ok-text="提交"
    cancel-text="关闭"
    @ok="handleBeforeOkAntdOk"
    @cancel="handleClose"
  >
    <SpATabs v-model:active-key="activeKey" :items="applicationDetailTabs" @change="handleTabClick">
      <template #contentRender="{ item }">
        <application-config
          v-if="item.key === 'applicationConfig'"
          ref="applicationConfigRef"
          :visible="applicationConfigVisible"
          :data="appId"
        />
        <application-crypto-config
          v-else-if="item.key === 'cryptoConfig'"
          ref="applicationCryptoConfigRef"
          :visible="cryptoConfigVisible"
          :data="appId"
        />
        <application-signature-config
          v-else-if="item.key === 'signatureConfig'"
          ref="applicationSignatureConfigRef"
          :visible="signatureConfigVisible"
          :data="appId"
        />
        <environment-variable-list
          v-else-if="item.key === 'environmentVariableConfig'"
          ref="environmentVariableListRef"
          :visible="environmentVariableConfigVisible"
          :data="appId"
        />
      </template>
    </SpATabs>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { message } from 'antdv-next';
  import ApplicationSignatureConfig from './ApplicationSignatureConfig.vue';
  import ApplicationConfig from './ApplicationConfig.vue';
  import ApplicationCryptoConfig from './ApplicationCryptoConfig.vue';
  import EnvironmentVariableList from './environment-variable/EnvironmentVariableList.vue';

  defineComponent({
    ApplicationConfig,
    ApplicationCryptoConfig,
    ApplicationSignatureConfig,
    EnvironmentVariableList,
  });

  // 定义子组件的类型
  interface ApplicationConfigComponent {
    validateAndSubmit: () => Promise<boolean>;
  }

  interface ApplicationCryptoConfigComponent {
    validateAndSubmit: () => Promise<boolean>;
  }

  interface ApplicationSignatureConfigComponent {
    validateAndSubmit: () => Promise<boolean>;
  }

  interface EnvironmentVariableListComponent {
    validateAndSubmit: () => Promise<boolean>;
  }

  const props = defineProps({
    data: {
      type: Object,
      required: false,
      default: () => {
        return {};
      },
    },
    open: {
      type: Boolean,
      required: true,
      default: () => false,
    },
  });

  const emit = defineEmits(['event']);

  const modalWidth = 'min(1100px, calc(100vw - 32px))';
  const modalVisible = ref(false);
  const applicationConfigVisible = ref(true);
  const cryptoConfigVisible = ref(false);
  const signatureConfigVisible = ref(false);
  const environmentVariableConfigVisible = ref(false);

  const configVisibleMap = {
    applicationConfig: applicationConfigVisible,
    cryptoConfig: cryptoConfigVisible,
    signatureConfig: signatureConfigVisible,
    environmentVariableConfig: environmentVariableConfigVisible,
  } as const;

  // 使用明确的类型定义子组件引用
  const applicationConfigRef = ref<Ref<ApplicationConfigComponent> | null>(null);
  const applicationCryptoConfigRef = ref<Ref<ApplicationCryptoConfigComponent> | null>(null);
  const applicationSignatureConfigRef = ref<Ref<ApplicationSignatureConfigComponent> | null>(null);
  const environmentVariableListRef = ref<Ref<EnvironmentVariableListComponent> | null>(null);

  const activeKey = ref<string | number>('applicationConfig');
  const applicationDetailTabs = [
    { key: 'applicationConfig', label: '应用配置' },
    { key: 'cryptoConfig', label: '密钥配置' },
    { key: 'signatureConfig', label: '签名配置' },
    { key: 'environmentVariableConfig', label: '环境变量配置' },
  ];
  const appId = ref('');
  const getApplicationConfig = (data: any) => {
    appId.value = data.appId;
  };
  const handleTabClick = (key: string | number) => {
    activeKey.value = key;
    Object.values(configVisibleMap).forEach((visible) => {
      visible.value = false;
    });

    const targetKey =
      typeof key === 'number'
        ? Object.keys(configVisibleMap)[key] // 数字索引转对应 key
        : key;

    const targetVisible = configVisibleMap[targetKey];
    if (targetVisible) {
      targetVisible.value = true;
    }
  };

  const reset = () => {
    activeKey.value = 'applicationConfig';
    appId.value = '';
    applicationConfigVisible.value = true;
    cryptoConfigVisible.value = false;
    signatureConfigVisible.value = false;
    environmentVariableConfigVisible.value = false;
  };
  const handleClose = () => {
    reset();
    emit('event', 'close', false);
  };
  const handleBeforeOkAntdOk = async () => {
    let closed = false;
    await handleBeforeOk((value: boolean) => {
      closed = value !== false;
    });
    if (!closed) modalVisible.value = true;
  };
  const handleBeforeOk = async (done: (closed: boolean) => void) => {
    if (applicationConfigVisible.value && applicationConfigRef.value) {
      const result = await applicationConfigRef.value.validateAndSubmit();
      if (result) {
        message.success('修改应用配置成功');
        handleClose();
        emit('event', 'search');
        done(true);
      } else {
        message.error('修改应用配置失败');
        done(false);
      }
    } else if (cryptoConfigVisible.value && applicationCryptoConfigRef.value) {
      const result = await applicationCryptoConfigRef.value.validateAndSubmit();
      if (result) {
        message.success('修改应用密钥配置成功');
        handleClose();
        emit('event', 'search');
        done(true);
      } else {
        message.error('修改应用密钥配置失败');
        done(false);
      }
    } else if (signatureConfigVisible.value && applicationSignatureConfigRef.value) {
      const result = await applicationSignatureConfigRef.value.validateAndSubmit();
      if (result) {
        message.success('修改应用签名配置成功');
        handleClose();
        done(true);
      } else {
        message.error('修改应用签名配置失败');
        done(false);
      }
    } else if (environmentVariableConfigVisible.value && environmentVariableListRef.value) {
      handleClose();
      done(true);
    }
  };
  watch(
    () => props.open,
    (newValue) => {
      modalVisible.value = newValue;
      if (newValue) {
        getApplicationConfig(props.data);
      }
    },
    {
      deep: true,
      immediate: true,
    },
  );
</script>
