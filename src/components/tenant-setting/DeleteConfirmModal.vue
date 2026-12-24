<template>
  <SpAModal
    :open="open"
    :width="520"
    :ok-text="'确认'"
    :cancel-text="'取消'"
    :ok-button-props="{ danger: true }"
    :destroy-on-hidden="true"
    @ok="handleConfirm"
    @cancel="handleCancel"
  >
    <template #title>
      <div class="danger-modal-title"><SpIcon name="ExclamationCircleFilled" /> 警告：危险操作！</div>
    </template>
    <div class="danger-modal-content">
      <SpATypographyTitle :heading="6"
        >您即将删除租户[<span class="danger-info">{{ tenantId }}</span
        >]</SpATypographyTitle
      >
      <p>这将导致：</p>
      <ul>
        <li>[✓] 数据永久丢失</li>
        <li>[✓] 相关关联信息被清除</li>
        <li>[✓] 无法通过任何方式恢复</li>
      </ul>
      <p>请输入 <span class="danger-text">"DELETE"</span> 确认您的操作。</p>
      <SpAInput v-model:value="deleteConfirmValue" placeholder="请输入DELETE" />
    </div>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { message } from 'antdv-next';
  import { deleteById } from '@/api/tenant';

  const props = defineProps({
    open: {
      type: Boolean,
      required: true,
    },
    tenantId: {
      type: [String, Number],
      default: '',
    },
    rowId: {
      type: [String, Number],
      default: '',
    },
  });

  const emit = defineEmits(['update:open', 'success']);

  const deleteConfirmValue = ref('');

  const handleConfirm = async () => {
    if (deleteConfirmValue.value !== 'DELETE') {
      message.error('请输入 DELETE 确认删除操作');
      return false;
    }
    const data = await deleteById({ id: props.rowId });
    if (data) {
      message.success('删除成功');
      emit('success');
      emit('update:open', false);
      return true;
    }
    message.error({
      content: '删除失败',
      duration: 2,
    });
    return false;
  };

  const handleCancel = () => {
    deleteConfirmValue.value = '';
    emit('update:open', false);
  };
</script>

<style scoped lang="less">
  // 危险操作 Modal 样式

  .danger-modal-title {
    font-size: 16px;
    font-weight: bold;
    color: var(--sp-danger-6);
  }

  .danger-modal-content {
    line-height: 1.8;

    p {
      margin-bottom: 12px;
    }

    ul {
      margin-left: 20px;
      margin-bottom: 12px;
    }
  }

  .danger-info {
    color: var(--sp-danger-6);
  }

  .danger-text {
    color: var(--sp-danger-6);
    text-decoration: underline;
  }
</style>
