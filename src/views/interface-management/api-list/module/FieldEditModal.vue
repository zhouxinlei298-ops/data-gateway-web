<template>
  <SpAModal
    :open="open"
    :width="modalWidth"
    title-align="start"
    :title="title"
    ok-text="确定"
    cancel-text="关闭"
    @ok="handleSubmit"
    @cancel="handleClose"
  >
    <FieldEditForm v-if="open" ref="formRef" :field-type="fieldType" :data="data" />
  </SpAModal>
</template>

<script setup lang="ts">
  import FieldEditForm from './FieldEditForm.vue';

  const props = defineProps<{
    open: boolean;
    title: string;
    data: Record<string, any>;
    fieldType: 'request' | 'response';
  }>();

  const emit = defineEmits<{
    (e: 'update:open', value: boolean): void;
    (e: 'event', event: string, visible?: boolean): void;
  }>();

  const formRef = ref<InstanceType<typeof FieldEditForm>>();

  const modalWidth = 'min(1000px, calc(100vw - 32px))';

  const handleClose = () => {
    emit('update:open', false);
    emit('event', 'close', false);
  };

  const handleSubmit = async () => {
    const saved = await formRef.value?.validateAndSubmit();
    if (saved) {
      handleClose();
      emit('event', 'search');
    }
  };
</script>
