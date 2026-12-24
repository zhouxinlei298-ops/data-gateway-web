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
          <SpAFormItem name="appId" label="应用ID">
            <SpCopyText :text="formModel.appId" masked mask-type="appId" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="appType" label="应用类型">
            <SpAInput v-model:value="formModel.appTypeName" placeholder="请输入应用类型" disabled />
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
              :auto-size="{
                minRows: 1,
                maxRows: 4,
              }"
              placeholder="请输入应用简介"
            />
          </SpAFormItem>
        </SpACol>
      </SpARow>
    </SpAForm>
  </div>
</template>

<script lang="ts" setup>
  import { update, getByAppId } from '@/api/application';
  import { dataSourceManager } from '@sparkzxl/ui-components';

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
  const formModel = ref<any>({
    id: null,
    appId: null,
    appType: '',
    appName: '',
    description: '',
    endpoint: '',
    rpcType: '',
    status: true,
  });
  const rpcTypeDataSource = ref();
  const loadData = async (appId: string) => {
    if (appId === '') return;
    rpcTypeDataSource.value = dataSourceManager.createHttpSource(
      {
        url: '/admin/dict/listByDataTypes',
        parameter: { dataType: 'rpcType' },
        method: 'post',
      },
      { props: { batch: true } },
    );
    formModel.value = await getByAppId({ appId });
  };
  const validateAndSubmit = async () => {
    try {
      await formRef.value?.validate();
    } catch {
      return false;
    }
    return update(formModel.value);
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
