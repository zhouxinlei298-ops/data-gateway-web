<template>
  <SpAModal
    :open="open"
    width="min(560px, calc(100vw - 32px))"
    :mask="{ closable: false }"
    :confirm-loading="saving"
    :title="title"
    @cancel="handleCancel"
    @ok="handleConfirm"
  >
    <SpAForm ref="formRef" :model="itemForm" layout="vertical">
      <SpAFormItem name="sourceValue" label="源值" :rules="[{ required: true, message: '请输入源值' }]">
        <SpAInput v-model:value="itemForm.sourceValue" placeholder="请输入源值" allow-clear />
      </SpAFormItem>
      <SpAFormItem name="targetValue" label="目标值" :rules="[{ required: true, message: '请输入目标值' }]">
        <SpAInput v-model:value="itemForm.targetValue" placeholder="请输入目标值" allow-clear />
      </SpAFormItem>
      <SpAFormItem name="sort" label="排序">
        <SpAInputNumber v-model:value="itemForm.sort" :min="0" placeholder="0" />
      </SpAFormItem>
    </SpAForm>
  </SpAModal>
</template>

<script setup lang="ts">
  import type { FormInstance } from 'antdv-next';
  import type { ValueMappingItemSaveItem } from '@/api/value-mapping-item';

  const props = defineProps<{
    open: boolean;
    title: string;
    saving?: boolean;
    valueMappingId?: string | number;
    initialValue?: ValueMappingItemSaveItem;
  }>();

  const emit = defineEmits<{
    (e: 'update:open', value: boolean): void;
    (e: 'cancel'): void;
    (e: 'confirm', value: ValueMappingItemSaveItem): void;
  }>();

  const formRef = ref<FormInstance>();

  const buildEmptyForm = (): ValueMappingItemSaveItem => ({
    valueMappingId: props.valueMappingId,
    sourceValue: '',
    targetValue: '',
    sort: 0,
  });

  const itemForm = ref<ValueMappingItemSaveItem>(buildEmptyForm());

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
    emit('confirm', { ...itemForm.value, valueMappingId: props.valueMappingId });
  };

  watch(
    () => props.open,
    (open) => {
      itemForm.value = open && props.initialValue ? { ...props.initialValue } : buildEmptyForm();
    },
  );
</script>
