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
          <SpAFormItem name="signType" label="签名模式" required>
            <SpSelectDS v-model="formModel.signType" :datasource="signTypeDataSource" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="signAlgorithm" label="签名算法" required>
            <SpSelectDS v-model="formModel.signAlgorithm" :datasource="signAlgorithmDataSource" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="algorithmName" label="签名算法名称">
            <SpAInput v-model:value="formModel.algorithmName" placeholder="请输入签名算法名称" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="appKey" label="访问密钥（AK）" required>
            <SpAInputPassword v-model:value="formModel.appKey" placeholder="请输入访问密钥（AK）" allow-toggle />
            <SpCopyText v-if="formModel.appKey" :text="formModel.appKey" icon-only />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="appSecret" label="秘密密钥（SK）" required>
            <SpAInputPassword v-model:value="formModel.appSecret" placeholder="请输入秘密密钥（SK）" allow-toggle />
            <SpCopyText v-if="formModel.appSecret" :text="formModel.appSecret" icon-only />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="verifySign" label="请求验签">
            <SpACheckbox v-model:value="formModel.verifySign">
              <SpATypographyText type="secondary">
                请求是否需要验签
                <SpATooltip title="如果开启，则会对请求参数启用验签">
                  <SpIcon name="QuestionCircleOutlined" />
                </SpATooltip>
              </SpATypographyText>
            </SpACheckbox>
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="addSign" label="响应加签">
            <SpACheckbox v-model:value="formModel.addSign">
              <SpATypographyText type="secondary">
                响应是否需要加签
                <SpATooltip title="如果开启，则会对响应数据启用加签">
                  <SpIcon name="QuestionCircleOutlined" />
                </SpATooltip>
              </SpATypographyText>
            </SpACheckbox>
          </SpAFormItem>
        </SpACol>
      </SpARow>
    </SpAForm>
  </div>
</template>

<script lang="ts" setup>
  import { getSignatureByAppId, saveSignature, updateSignatureById } from '@/api/application';
  import { dataSourceManager } from '@sparkzxl/ui-components';

  const generateFormModel = () => {
    return {
      id: null,
      appId: null,
      signType: null,
      signAlgorithm: null,
      appKey: null,
      appSecret: null,
      verifySign: false,
      addSign: false,
      algorithmName: null,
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
  const signTypeDataSource = ref();
  const signAlgorithmDataSource = ref();
  const loadData = async (appId: string) => {
    signTypeDataSource.value = dataSourceManager.createHttpSource(
      {
        url: '/admin/dict/listByDataTypes',
        parameter: { dataType: 'signType' },
        method: 'post',
      },
      { props: { batch: true } },
    );
    signAlgorithmDataSource.value = dataSourceManager.createHttpSource(
      {
        url: '/admin/dict/listByDataTypes',
        parameter: { dataType: 'signAlgorithm' },
        method: 'post',
      },
      { props: { batch: true } },
    );

    const data = await getSignatureByAppId({ appId });
    if (data !== null) {
      formModel.value = data;
    } else {
      formModel.value.appId = appId;
    }
  };
  const validateAndSubmit = async () => {
    try {
      await formRef.value?.validate();
    } catch {
      return false;
    }
    const submitData = formModel.value;
    return submitData.id !== null ? updateSignatureById(submitData) : saveSignature(submitData);
  };
  defineExpose({
    validateAndSubmit,
  });
  watchEffect(() => {
    // 在这里，你可以访问watchedValue的最新值
    if (props.visible) {
      loadData(props.data);
    }
  });
</script>
