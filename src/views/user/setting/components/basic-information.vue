<template>
  <SpAForm ref="formRef" :model="formData" class="form" :label-col-props="{ span: 8 }" :wrapper-col-props="{ span: 16 }">
    <SpAFormItem
      name="email"
      :label="translate('userSetting.basicInfo.form.label.name')"
      :rules="[
        {
          required: true,
          message: translate('userSetting.form.error.name.required'),
        },
      ]"
    >
      <SpAInput v-model:value="formData.name" :placeholder="translate('userSetting.basicInfo.placeholder.name')" />
    </SpAFormItem>
    <SpAFormItem
      name="email"
      :label="translate('userSetting.basicInfo.form.label.email')"
      :rules="[
        {
          required: true,
          message: translate('userSetting.form.error.email.required'),
        },
      ]"
    >
      <SpAInput v-model:value="formData.email" :placeholder="translate('userSetting.basicInfo.placeholder.email')" />
    </SpAFormItem>
    <SpAFormItem
      name="nickname"
      :label="translate('userSetting.basicInfo.form.label.nickname')"
      :rules="[
        {
          required: true,
          message: translate('userSetting.form.error.nickname.required'),
        },
      ]"
    >
      <SpAInput v-model:value="formData.nickname" :placeholder="translate('userSetting.basicInfo.placeholder.nickname')" />
    </SpAFormItem>
    <SpAFormItem
      name="gender"
      :label="translate('userSetting.basicInfo.form.label.gender')"
      :rules="[
        {
          required: true,
          message: translate('userSetting.form.error.gender.required'),
        },
      ]"
    >
      <SpASelect
        v-model:value="formData.gender"
        :placeholder="translate('userSetting.basicInfo.placeholder.gender')"
        :options="genderOptions"
      />
    </SpAFormItem>
    <SpAFormItem name="address" :label="translate('userSetting.basicInfo.form.label.address')">
      <SpAInput v-model:value="formData.address" :placeholder="translate('userSetting.basicInfo.placeholder.address')" />
    </SpAFormItem>
    <SpAFormItem>
      <SpASpace>
        <SpAButton color="primary" variant="solid" @click="validate">
          {{ translate('userSetting.save') }}
        </SpAButton>
        <SpAButton @click="reset">
          {{ translate('userSetting.reset') }}
        </SpAButton>
      </SpASpace>
    </SpAFormItem>
  </SpAForm>
</template>

<script lang="ts" setup>
  import type { FormInstance } from 'antdv-next';
  import { BasicInfoModel } from '@/api/user-center';
  import { message } from 'antdv-next';
  import { updateUserBasicInfo } from '@/api/user';
  import { UserInfo } from '@/store/modules/user/types';
  import { PropType } from 'vue';
  import { translate } from '@/locale';

  const props = defineProps({
    data: {
      type: Object as PropType<UserInfo>,
      default() {
        return {};
      },
    },
  });
  const genderOptions = [
    { label: '男', value: '男' },
    { label: '女', value: '女' },
    { label: '未知', value: '未知' },
  ];

  const formRef = ref<FormInstance>();
  const formData = ref<BasicInfoModel>({
    id: props.data.id as string,
    name: props.data.name as string,
    nickname: props.data.nickname as string,
    email: props.data.email as string,
    gender: props.data.gender as string,
    address: props.data.address as string,
  });
  const validate = async () => {
    try {
      await formRef.value?.validate();
    } catch {
      return;
    }
    const result = await updateUserBasicInfo(formData.value);
    if (result) {
      message.success('用户信息保存成功');
    } else {
      message.error({
        content: '用户信息保存失败',
        duration: 2,
      });
    }
  };
  const reset = async () => {
    await formRef.value?.resetFields();
    formData.value = {
      id: props.data.id as string,
      name: '',
      nickname: '',
      email: '',
      gender: '',
      address: '',
    };
  };
</script>

<style scoped lang="less">
  .form {
    width: 540px;
    margin: 0 auto;
  }
</style>
