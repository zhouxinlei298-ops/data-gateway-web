<template>
  <div class="sms-template-edit">
    <div class="sms-template-edit__form">
      <SpEditForm ref="formRef" v-bind="$attrs" @event="forwardEvent" />
    </div>
  </div>
</template>

<script setup lang="ts">
  import { ref } from 'vue';

  defineOptions({
    name: 'SmsTemplateEditForm',
    inheritAttrs: false,
  });

  type EditFormInstance = {
    formModel?: Record<string, unknown>;
    validate?: () => Promise<boolean>;
    validateAndSubmit?: () => Promise<boolean>;
    resetForm?: () => void;
    clearForm?: () => void;
    registerDatasourceUpdater?: (...args: unknown[]) => void;
    executeDependencyAction?: (...args: unknown[]) => void;
    triggerDependency?: (fieldCode: string, watchValue?: unknown) => Promise<void>;
  };

  const emit = defineEmits<{
    event: [eventName: string, ...args: unknown[]];
  }>();

  const formRef = ref<EditFormInstance>();

  const forwardEvent = (eventName: string, ...args: unknown[]) => emit('event', eventName, ...args);

  defineExpose({
    validate: () => formRef.value?.validate?.(),
    validateAndSubmit: () => formRef.value?.validateAndSubmit?.(),
    resetForm: () => formRef.value?.resetForm?.(),
    clearForm: () => formRef.value?.clearForm?.(),
    get formModel() {
      return formRef.value?.formModel;
    },
    registerDatasourceUpdater: (...args: unknown[]) => formRef.value?.registerDatasourceUpdater?.(...args),
    executeDependencyAction: (...args: unknown[]) => formRef.value?.executeDependencyAction?.(...args),
    triggerDependency: (fieldCode: string, watchValue?: unknown) => formRef.value?.triggerDependency?.(fieldCode, watchValue),
  });
</script>

<style scoped lang="less">
  .sms-template-edit {
    min-width: 0;
  }
</style>
