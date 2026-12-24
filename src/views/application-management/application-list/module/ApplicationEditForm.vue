<template>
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
        <SpAFormItem name="appType" label="应用类型">
          <SpSelectDS v-model="formModel.appType" :datasource="appTypeDataSource" />
        </SpAFormItem>
      </SpACol>
      <SpACol :span="12">
        <SpAFormItem name="appName" label="应用名称">
          <SpAInput v-model:value="formModel.appName" placeholder="请输入应用名称" />
        </SpAFormItem>
      </SpACol>
      <SpACol :span="12">
        <SpAFormItem name="rpcType" label="RPC类型" required>
          <SpSelectDS v-model="formModel.rpcType" :datasource="rpcTypeDataSource" />
        </SpAFormItem>
      </SpACol>
      <SpACol :span="12">
        <SpAFormItem name="endpoint" label="端点URL">
          <SpAInput v-model:value="formModel.endpoint" placeholder="请输入端点URL" />
        </SpAFormItem>
      </SpACol>
      <SpACol :span="12">
        <SpAFormItem name="description" label="应用描述">
          <SpATextarea
            v-model:value="formModel.description"
            :max-length="4000"
            allow-clear
            show-count
            :auto-size="{ minRows: 1, maxRows: 4 }"
            placeholder="请输入应用简介"
          />
        </SpAFormItem>
      </SpACol>
    </SpARow>
  </SpAForm>
</template>

<script setup lang="ts">
  import type { FormInstance } from 'antdv-next';
  import { message } from 'antdv-next';
  import { save } from '@/api/application';
  import { dataSourceManager } from '@sparkzxl/ui-components';

  const props = defineProps<{
    data: Record<string, any>;
  }>();

  const generateFormModel = () => ({
    id: null,
    appId: null,
    appName: null,
    appType: null,
    description: null,
    endpoint: null,
    rpcType: 'http',
    status: true,
  });

  const formRef = ref<FormInstance>();
  const formModel = ref(generateFormModel());
  const rpcTypeDataSource = ref();
  const appTypeDataSource = ref();

  const initFormData = () => {
    rpcTypeDataSource.value = dataSourceManager.createHttpSource(
      {
        url: '/admin/dict/listByDataTypes',
        parameter: { dataType: 'rpcType' },
        method: 'post',
      },
      { props: { batch: true } },
    );
    appTypeDataSource.value = dataSourceManager.createHttpSource(
      {
        url: '/admin/dict/listByDataTypes',
        parameter: { dataType: 'applicationType' },
        method: 'post',
      },
      { props: { batch: true } },
    );
    formModel.value = { ...generateFormModel(), ...props.data };
  };

  const validateAndSubmit = async () => {
    try {
      await formRef.value?.validate();
    } catch {
      return false;
    }

    if (formModel.value.appType === '') {
      message.error({ content: '应用类型为空', duration: 2 });
      return false;
    }

    const result = await save(formModel.value);
    if (result) {
      message.success('操作成功');
      return true;
    }
    message.error('操作失败');
    return false;
  };

  onMounted(initFormData);

  defineExpose({ validateAndSubmit });
</script>
