<template>
  <SpAModal
    :open="open"
    width="min(680px, calc(100vw - 32px))"
    title="表单模板预览"
    title-align="start"
    cancel-text="关闭"
    :footer="readonlyModalFooter"
    destroy-on-hidden
    @cancel="emit('update:open', false)"
  >
    <TemplateParamsPreviewForm :params="params" />
  </SpAModal>
</template>

<script setup lang="ts">
  import { TemplateParam } from '../utils';
  import TemplateParamsPreviewForm from './TemplateParamsPreviewForm.vue';
  import { readonlyModalFooter } from '@/utils/modal-footer';

  defineProps<{
    open: boolean;
    params: TemplateParam[];
  }>();

  const emit = defineEmits<{
    (event: 'update:open', value: boolean): void;
  }>();
</script>
