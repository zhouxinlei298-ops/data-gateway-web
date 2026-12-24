<template>
  <SpAModal
    :open="open"
    :width="modalWidth"
    title-align="start"
    title="创建自建应用"
    ok-text="提交"
    cancel-text="关闭"
    @ok="handleSubmit"
    @cancel="handleClose"
  >
    <ApplicationEditForm v-if="open" ref="formRef" :data="data" />
  </SpAModal>
</template>

<script setup lang="ts">
  import ApplicationEditForm from './ApplicationEditForm.vue';

  const props = defineProps<{
    open: boolean;
    data: Record<string, any>;
  }>();

  const emit = defineEmits<{
    (e: 'update:open', value: boolean): void;
    (e: 'event', event: string, visible?: boolean): void;
  }>();

  const formRef = ref<InstanceType<typeof ApplicationEditForm>>();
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
