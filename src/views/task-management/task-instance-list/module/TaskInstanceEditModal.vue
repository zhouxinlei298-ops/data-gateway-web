<template>
  <!-- SpAModal 即 antdv Modal 别名，无 hide-ok prop（误用会漏隐藏 ok 按钮导致底部双「关闭」）。
       详情（readonly）模式用 antdv-next footer 参数化能力（footer 函数入参 extra.CancelBtn / OkBtn）
       显式只保留框架「关闭」按钮（自动接 cancelText 与 @cancel），编辑模式保持默认「关闭 / 提交」底栏。 -->
  <SpAModal
    :open="open"
    :width="modalWidth"
    title-align="start"
    :title="title"
    ok-text="提交"
    cancel-text="关闭"
    :footer="readonly ? readonlyModalFooter : undefined"
    :ok-button-props="{ loading: submitting }"
    @ok="handleSubmit"
    @cancel="handleClose"
  >
    <TaskInstanceForm v-if="open" ref="formRef" :data="data" />
  </SpAModal>
</template>

<script setup lang="ts">
  import TaskInstanceForm from './TaskInstanceForm.vue';
  import { readonlyModalFooter } from '@/utils/modal-footer';

  defineProps<{
    open: boolean;
    title: string;
    data?: Record<string, any>;
    readonly?: boolean;
  }>();

  const emit = defineEmits<{
    (e: 'update:open', value: boolean): void;
    (e: 'event', event: string, visible?: boolean): void;
  }>();

  const formRef = ref<InstanceType<typeof TaskInstanceForm>>();
  const submitting = computed(() => formRef.value?.submitting ?? false);

  const modalWidth = 'min(1000px, calc(100vw - 32px))';

  // 需 h() 渲染为 VNode；按钮自动接 cancelText（关闭）与 @cancel，无需手动绑事件。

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
