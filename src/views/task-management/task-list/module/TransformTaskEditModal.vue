<template>
  <SpAModal v-model:open="modalVisible" :width="'min(1120px, 92vw)'" title-align="start" :title="title" @cancel="handleClose">
    <TransformTaskForm ref="formRef" v-model:current="currentStep" :data="data" />
    <!-- 底部一行（设计稿 u-wizard-modal__footer）：左侧步骤进度，右侧「关闭 | 上一步 | 下一步/提交」 -->
    <template #footer>
      <div class="task-edit-modal-footer">
        <span class="task-edit-modal-footer-meta">步骤 {{ currentStep + 1 }} / {{ stepCount }}</span>
        <SpASpace size="small">
          <SpAButton :disabled="submitting" @click="handleClose">关闭</SpAButton>
          <SpAButton :disabled="currentStep <= 0 || submitting" @click="goPrev">上一步</SpAButton>
          <SpAButton v-if="currentStep < stepCount - 1" color="primary" variant="solid" :disabled="submitting" @click="goNext"
            >下一步</SpAButton
          >
          <SpAButton v-else color="primary" variant="solid" :loading="submitting" @click="handleSubmit">提交</SpAButton>
        </SpASpace>
      </div>
    </template>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { nextTick, watch } from 'vue';
  import { message } from 'antdv-next';
  import { save, update } from '@/api/task';
  import TransformTaskForm from './TransformTaskForm.vue';

  const props = defineProps({
    open: {
      type: Boolean,
      required: true,
      default: () => false,
    },
    title: {
      type: String,
      required: true,
      default: () => {
        return '编辑';
      },
    },
    data: {
      type: Object,
      required: false,
      default: () => {
        return {};
      },
    },
  });

  const emit = defineEmits(['refresh', 'event']);

  const formRef = ref();
  const modalVisible = ref(false);
  const currentStep = ref(0);

  const submitting = ref(false);

  // 总步数与 TransformTaskForm 的 stepItems 对齐（表单挂载前回退 3）
  const STEP_COUNT_FALLBACK = 3;
  const stepCount = computed(() => formRef.value?.stepItems?.length || STEP_COUNT_FALLBACK);

  // 底部导航：上一步/下一步钳位换步；提交沿用 validateForSubmit 校验提交链路；@cancel 承接头部关闭图标与 ESC 关闭
  const goPrev = () => {
    currentStep.value = Math.max(0, currentStep.value - 1);
  };

  const goNext = () => {
    currentStep.value = Math.min(stepCount.value - 1, currentStep.value + 1);
  };

  const handleSubmit = async () => {
    if (submitting.value) {
      return;
    }
    submitting.value = true;
    try {
      await handleBeforeOkAntdOk();
    } finally {
      submitting.value = false;
    }
  };

  const handleClose = () => {
    formRef.value?.resetForm();
    currentStep.value = 0;
    modalVisible.value = false;
    emit('event', 'close', false);
  };

  const handleBeforeOkAntdOk = async () => {
    let closed = true;
    try {
      await formRef.value?.validateForSubmit();
    } catch {
      closed = false;
    }

    if (closed) {
      try {
        const submitData = formRef.value?.getSubmitData();
        const data = submitData.id !== null ? await update(submitData) : await save(submitData);
        if (data) {
          message.success('操作成功');
          handleClose();
          emit('event', 'search');
          emit('refresh');
          return;
        }
        message.error('操作失败');
        closed = false;
      } catch (error) {
        console.warn('[TransformTaskEditModal] submit failed', error);
        message.error('操作失败');
        closed = false;
      }
    }

    if (!closed) {
      modalVisible.value = true;
    }
  };

  watch(
    () => props.open,
    async (newValue) => {
      modalVisible.value = newValue;
      if (newValue) {
        currentStep.value = 0;
        await nextTick();
        await formRef.value?.initFormModel(props.data);
      }
    },
    {
      immediate: true,
    },
  );
</script>

<style lang="less" scoped>
  // 底部一行（设计稿 u-wizard-modal__footer）：左进度文案 tertiary、右按钮组
  .task-edit-modal-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
  }

  .task-edit-modal-footer-meta {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }
</style>
