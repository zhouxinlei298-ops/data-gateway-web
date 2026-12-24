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
          <SpAFormItem name="type" label="模型类型">
            <SpSelectDS v-model="formModel.type" :datasource="applicationTypeDataSource" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="code" label="模型编码">
            <SpAInput v-model:value="formModel.code" placeholder="请输入模型编码" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="name" label="模型名称">
            <SpAInput v-model:value="formModel.name" placeholder="请输入模型名称" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="version" label="版本号" required>
            <SpAInput v-model:value="formModel.version" placeholder="请输入版本号" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="description" label="模型描述">
            <SpATextarea
              v-model:value="formModel.description"
              :max-length="4000"
              allow-clear
              show-count
              :auto-size="{
                minRows: 1,
                maxRows: 4,
              }"
              placeholder="请输入模型描述"
            />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="status" label="状态" required>
            <SpASwitch v-model:value="formModel.status" :default-checked="true" />
          </SpAFormItem>
        </SpACol>
      </SpARow>
    </SpAForm>
  </div>
</template>

<script lang="ts" setup>
  import { update } from '@/api/model';
  import { dataSourceManager } from '@sparkzxl/ui-components';

  const generateFormModel = () => {
    return {
      id: null,
      type: null,
      code: null,
      name: null,
      description: null,
      version: '1.0',
      status: true,
    };
  };

  const props = defineProps({
    visible: {
      type: Boolean,
      required: true,
      default: () => false,
    },
    data: {
      type: Object,
      required: false,
      default: () => {
        return {};
      },
    },
  });

  const formRef = ref();
  const formModel = ref<any>(generateFormModel());
  const loadData = async (data: object) => {
    formModel.value = data;
  };
  const applicationTypeDataSource = dataSourceManager.createHttpSource(
    {
      url: '/admin/dict/listByDataTypes',
      parameter: { dataType: 'applicationType' },
      method: 'post',
    },
    { props: { batch: true } },
  );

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

<style scoped lang="less"></style>
