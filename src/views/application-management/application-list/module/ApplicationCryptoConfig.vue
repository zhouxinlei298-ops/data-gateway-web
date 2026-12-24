<template>
  <div style="padding: 10px 0 0 20px">
    <SpAForm
      ref="formRef"
      :model="formModel"
      :label-col-props="{ span: 6 }"
      :wrapper-col-props="{ span: 18 }"
      auto-label-width
      label-align="end"
    >
      <SpARow :gutter="16">
        <SpACol :span="12">
          <SpAFormItem name="cryptoType" label="加密类型">
            <SpSelectDS v-model="formModel.cryptoType" :datasource="cryptoTypeDataSource" />
          </SpAFormItem>
        </SpACol>
        <SpACol v-if="formModel.cryptoType === 'SM4'" :span="12">
          <SpAFormItem name="algorithmName" label="算法名称">
            <SpAInput v-model:value="formModel.algorithmName" placeholder="请输入算法名称" />
          </SpAFormItem>
        </SpACol>
        <SpACol v-if="formModel.cryptoType === 'SM4'" :span="12">
          <SpAFormItem name="cryptoKey" label="加密key">
            <SpAInputPassword v-model:value="formModel.cryptoKey" placeholder="请输入加密key" allow-toggle />
            <SpCopyText v-if="formModel.cryptoKey" :text="formModel.cryptoKey" icon-only />
          </SpAFormItem>
        </SpACol>
        <SpACol v-if="formModel.cryptoType === 'SM4'" :span="12">
          <SpAFormItem name="cryptoIv" label="加密向量" required>
            <SpAInputPassword v-model:value="formModel.cryptoIv" placeholder="请输入加密向量" allow-toggle />
            <SpCopyText v-if="formModel.cryptoIv" :text="formModel.cryptoIv" icon-only />
          </SpAFormItem>
        </SpACol>
        <SpACol v-if="formModel.cryptoType === 'RSA'" :span="12">
          <SpAFormItem name="publicKey" label="公钥">
            <SpAInput v-model:value="formModel.publicKey" placeholder="请输入公钥" />
          </SpAFormItem>
        </SpACol>
        <SpACol v-if="formModel.cryptoType === 'RSA'" :span="12">
          <SpAFormItem name="privateKey" label="私钥" required>
            <SpAInputPassword v-model:value="formModel.privateKey" placeholder="请输入私钥" allow-toggle />
            <SpCopyText v-if="formModel.privateKey" :text="formModel.privateKey" icon-only />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="keyExpireTime" label="密钥过期时间">
            <SpADatePicker
              v-model:value="formModel.keyExpireTime"
              style="width: 100%"
              format="YYYY-MM-DD HH:mm:ss"
              value-format="YYYY-MM-DD HH:mm:ss"
            />
          </SpAFormItem>
        </SpACol>
      </SpARow>
    </SpAForm>
  </div>
</template>

<script lang="ts" setup>
  import { getCryptoByAppId, saveCrypto, updateCryptoById } from '@/api/application';
  import { dataSourceManager } from '@sparkzxl/ui-components';

  const generateFormModel = () => {
    return {
      id: null,
      appId: null,
      cryptoType: 'SM4',
      algorithmName: 'SM4/CTR/PKCS5PADDING',
      cryptoKey: null,
      cryptoIv: null,
      publicKey: null,
      privateKey: null,
      keyExpireTime: null,
    };
  };
  const props = defineProps({
    visible: {
      type: Boolean,
      required: true,
      default: () => false,
    },
    data: {
      type: String,
      required: false,
      default: () => {
        return '';
      },
    },
  });
  const formRef = ref();
  const formModel = ref<any>(generateFormModel());
  const cryptoTypeDataSource = ref();
  const loadData = async (appId: string) => {
    const result = await getCryptoByAppId({ appId });
    if (result !== null) {
      formModel.value = result;
    }
    formModel.value.appId = appId;
    cryptoTypeDataSource.value = dataSourceManager.createHttpSource(
      {
        url: '/admin/dict/listByDataTypes',
        parameter: { dataType: 'cryptoType' },
        method: 'post',
      },
      { props: { batch: true } },
    );
  };
  const changeCryptoType = async (data: string) => {
    if (data === 'SM4') {
      formModel.value.publicKey = '';
      formModel.value.privateKey = '';
    } else if (data === 'RSA') {
      formModel.value.algorithmName = '';
      formModel.value.cryptoKey = '';
      formModel.value.cryptoIv = '';
    } else if (data === 'AES') {
      formModel.value.algorithmName = '';
      formModel.value.publicKey = '';
      formModel.value.privateKey = '';
    }
  };
  const validateAndSubmit = async () => {
    try {
      await formRef.value?.validate();
    } catch {
      return false;
    }
    const submitData = formModel.value;
    return submitData.id !== null ? updateCryptoById(submitData) : saveCrypto(submitData);
  };
  defineExpose({
    validateAndSubmit,
  });
  watch(
    () => formModel.value.cryptoType,
    (newValue) => {
      changeCryptoType(newValue);
    },
    {
      deep: true,
      immediate: true,
    },
  );
  watchEffect(() => {
    // 在这里，你可以访问watchedValue的最新值
    if (props.visible) {
      loadData(props.data);
    }
  });
</script>
