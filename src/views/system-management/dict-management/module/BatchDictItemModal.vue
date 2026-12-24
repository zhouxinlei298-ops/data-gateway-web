<template>
  <SpAModal
    :open="open"
    width="min(800px, calc(100vw - 32px))"
    :mask="{ closable: false }"
    :confirm-loading="saving"
    :title="title"
    @cancel="handleCancel"
    @ok="handleConfirm"
  >
    <SpAForm ref="formRef" :model="itemForm" layout="vertical">
      <SpARow :gutter="16">
        <SpACol :span="12">
          <SpAFormItem name="dataCode" label="数据编码" :rules="[{ required: true, message: '请输入数据编码' }]">
            <SpAInput v-model:value="itemForm.dataCode" placeholder="请输入数据编码" allow-clear />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="dataName" label="数据名称" :rules="[{ required: true, message: '请输入数据名称' }]">
            <SpAInput v-model:value="itemForm.dataName" placeholder="请输入数据名称" allow-clear />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="dataValue" label="数据值" :rules="[{ required: true, message: '请输入数据值' }]">
            <SpAInput v-model:value="itemForm.dataValue" placeholder="请输入数据值" allow-clear />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="dataTags" label="数据标签">
            <SpSelectCreate v-model="dataTagsModel" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="universalStandardCode" label="通用标准代码">
            <SpAInput v-model:value="itemForm.universalStandardCode" placeholder="请输入通用标准代码" allow-clear />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="sort" label="排序">
            <SpAInputNumber v-model:value="itemForm.sort" :min="0" placeholder="0" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="status" label="状态">
            <SpASwitch v-model:checked="itemForm.status" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="24">
          <SpAFormItem name="remark" label="备注">
            <SpATextarea v-model:value="itemForm.remark" placeholder="请输入备注" allow-clear :auto-size="{ minRows: 2, maxRows: 4 }" />
          </SpAFormItem>
        </SpACol>
      </SpARow>
    </SpAForm>
  </SpAModal>
</template>

<script setup lang="ts">
  import type { FormInstance } from 'antdv-next';
  import type { DictSaveItem } from '@/api/dict';

  const props = defineProps<{
    open: boolean;
    title: string;
    saving?: boolean;
    dataType: string;
    initialValue?: DictSaveItem;
  }>();

  const emit = defineEmits<{
    (e: 'update:open', value: boolean): void;
    (e: 'cancel'): void;
    (e: 'confirm', value: DictSaveItem): void;
  }>();

  const formRef = ref<FormInstance>();

  const buildEmptyForm = (): DictSaveItem => ({
    dataType: props.dataType,
    dataCode: '',
    dataName: '',
    dataValue: '',
    dataTags: '',
    universalStandardCode: '',
    remark: '',
    sort: 0,
    status: true,
  });

  const itemForm = ref<DictSaveItem>(buildEmptyForm());

  const dataTagsModel = computed<string>({
    get: () =>
      (itemForm.value.dataTags || '')
        .split('|')
        .map((item) => item.trim())
        .filter(Boolean)
        .join(','),
    set: (value: string) => {
      itemForm.value.dataTags = value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
        .join('|');
    },
  });

  const handleCancel = () => {
    emit('cancel');
    emit('update:open', false);
  };

  const handleConfirm = async () => {
    try {
      await formRef.value?.validate();
    } catch {
      return;
    }
    emit('confirm', { ...itemForm.value });
  };

  watch(
    () => props.open,
    (open) => {
      itemForm.value = open && props.initialValue ? { ...props.initialValue } : buildEmptyForm();
    },
  );
</script>
