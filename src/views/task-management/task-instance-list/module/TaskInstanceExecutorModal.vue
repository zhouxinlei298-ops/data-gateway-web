<template>
  <SpAModal
    v-model:open="modalVisible"
    width="min(1000px, calc(100vw - 32px))"
    title-align="start"
    :title="title"
    ok-text="运行"
    cancel-text="关闭"
    :ok-button-props="okButtonProps"
    @ok="handleBeforeOkAntdOk"
    @cancel="handleClose"
  >
    <!-- 内容区两段式：①实例信息只读区（两列紧凑） ②执行参数确认区（纯只读展示，重试确认视图） -->
    <div class="task-instance-executor">
      <!-- 分区一：实例信息（只读），任务/RPC 元信息不参与编辑 -->
      <div class="task-instance-executor__section">
        <div class="task-instance-executor__section-title">实例信息</div>
        <div class="task-instance-executor__info-grid">
          <div class="task-instance-executor__info-item">
            <span class="task-instance-executor__info-label">任务名称</span>
            <span class="task-instance-executor__info-value">{{ formModel.taskName || '-' }}</span>
          </div>
          <div class="task-instance-executor__info-item">
            <span class="task-instance-executor__info-label">RPC类型</span>
            <span class="task-instance-executor__info-value">
              <SpATag color="magenta">{{ formModel.rpcType }}</SpATag>
            </span>
          </div>
          <div class="task-instance-executor__info-item">
            <span class="task-instance-executor__info-label">请求格式</span>
            <span class="task-instance-executor__info-value">{{ formModel.requestFormat || '-' }}</span>
          </div>
          <div class="task-instance-executor__info-item">
            <span class="task-instance-executor__info-label">请求方法</span>
            <span class="task-instance-executor__info-value">
              <SpATag v-if="formModel.requestMethod == 'GET'" color="success">{{ formModel.requestMethod }}</SpATag>
              <SpATag v-if="formModel.requestMethod == 'POST'" color="warning">{{ formModel.requestMethod }}</SpATag>
              <SpATag v-if="formModel.requestMethod == 'PUT'" color="processing">{{ formModel.requestMethod }}</SpATag>
              <SpATag v-if="formModel.requestMethod == 'DELETE'" color="error">{{ formModel.requestMethod }}</SpATag>
            </span>
          </div>
        </div>
      </div>
      <!-- 分区二：执行参数确认（纯只读展示），提交时仍整包发送 formModel -->
      <div class="task-instance-executor__section">
        <div class="task-instance-executor__section-title">执行参数</div>
        <div class="task-instance-executor__section-hint">重试将按以上内容重新请求目标接口</div>
        <SpATabs v-model:active-key="activeParamTab" class="task-instance-executor__tabs" :items="paramTabs">
          <template #contentRender="{ item }">
            <div class="task-instance-executor__readonly-block">{{
              item.key === 'requestUrl' ? formModel.requestUrl || '-' : prettyPayload(formModel[item.key]) || '-'
            }}</div>
          </template>
        </SpATabs>
      </div>
    </div>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { message } from 'antdv-next';
  import { executeData, getById } from '@/api/task-instance';
  import { useLoading } from '@sparkzxl/ui-components';

  const generateFormModel = () => {
    return {
      id: null,
      taskId: null,
      taskName: null,
      status: null,
      rpcType: null,
      requestUrl: null,
      requestFormat: null,
      requestMethod: null,
      requestHeaders: '',
      sourceData: '',
      sourceDecryptData: '',
      targetData: '',
      targetDecryptData: '',
    };
  };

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
    },
  });

  const emit = defineEmits(['event']);
  const modalVisible = ref(props.open);
  const formModel = ref<any>(generateFormModel());
  const { loading, setLoading } = useLoading(false);
  // 执行参数只读确认：上下 Tab 切换四个字段，避免纵向堆叠拥挤
  const activeParamTab = ref('targetData');
  const paramTabs = [
    { key: 'sourceData', label: '源数据' },
    { key: 'sourceDecryptData', label: '源解密数据' },
    { key: 'targetData', label: '目标数据' },
    { key: 'requestHeaders', label: '目标请求Header' },
    { key: 'targetDecryptData', label: '目标解密数据' },
    { key: 'requestUrl', label: '请求URL' },
  ];
  // 只读展示辅助：JSON 串格式化便于核对，失败回退原文；仅影响展示，不改 formModel
  const prettyPayload = (value: unknown) => {
    const text = String(value ?? '').trim();
    if (!text) return '';
    try {
      return JSON.stringify(JSON.parse(text), null, 2);
    } catch {
      return text;
    }
  };
  // 成功实例（status=3）不允许重跑，与后端 W-07 执行状态机一致，运行按钮禁用
  const okButtonProps = computed(() => ({
    loading: loading.value,
    disabled: Number(formModel.value.status) === 3,
  }));

  const initFormData = async (data: any) => {
    if (data !== undefined && data !== null) {
      if (data.id !== undefined && data.id !== null) {
        try {
          setLoading(true);
          const result = await getById({ id: data.id });

          formModel.value.id = result.id;
          formModel.value.taskId = result.taskId;
          formModel.value.taskName = result.taskName;
          formModel.value.status = result.status;
          formModel.value.rpcType = result.rpcType;
          formModel.value.requestUrl = result.requestUrl;
          formModel.value.requestFormat = result.requestFormat;
          formModel.value.requestMethod = result.requestMethod;
          formModel.value.requestHeaders = result.requestHeaders || '';
          formModel.value.sourceData = result.sourceData || '';
          formModel.value.sourceDecryptData = result.sourceDecryptData || '';
          formModel.value.targetData = result.targetData || '';
          formModel.value.targetDecryptData = result.targetDecryptData || '';
        } catch (error) {
          message.error('获取任务实例数据失败');
          console.error('Error fetching task instance data:', error);
          // 降级处理：使用传入的数据
          formModel.value = data;
          formModel.value.id = data.id;
          formModel.value.taskId = data.taskId;
          formModel.value.taskName = data.taskName;
          formModel.value.status = data.status;
          formModel.value.rpcType = data.rpcType;
          formModel.value.requestUrl = data.requestUrl;
          formModel.value.requestFormat = data.requestFormat;
          formModel.value.requestMethod = data.requestMethod;
          formModel.value.requestHeaders = data.requestHeaders || '';
          formModel.value.sourceData = data.sourceData || '';
          formModel.value.sourceDecryptData = data.sourceDecryptData || '';
          formModel.value.targetData = data.targetData || '';
          formModel.value.targetDecryptData = data.targetDecryptData || '';
        } finally {
          setLoading(false);
        }
      } else {
        // 没有 id 的情况，直接使用传入的数据
        formModel.value = data;
      }
    }
  };
  const resetForm = () => {
    formModel.value = generateFormModel();
  };
  const handleClose = () => {
    resetForm();
    emit('event', 'close', false);
  };
  const handleBeforeOkAntdOk = async () => {
    let closed = false;
    await handleBeforeOk((value: boolean) => {
      closed = value !== false;
    });
    if (!closed) modalVisible.value = true;
  };
  const handleBeforeOk = async (done: (closed: boolean) => void) => {
    setLoading(true);
    try {
      const submitData = formModel.value;
      const data = await executeData(submitData);
      if (data) {
        message.success('操作成功');
        done(true);
        // 仅成功后关闭并刷新列表；失败留在弹窗内（数据不丢），便于修正后重试
        handleClose();
        emit('event', 'search');
      } else {
        message.error('操作失败');
        done(false);
      }
    } catch {
      // 失败不关弹窗：保留已填数据，用户可见错误后修正重试
      message.error('执行失败，请检查参数后重试');
      done(false);
    } finally {
      setLoading(false);
    }
  };
  watch(
    () => props.open,
    async (newValue) => {
      modalVisible.value = newValue;
      if (newValue && props.data) {
        await initFormData(props.data);
      }
    },
    {
      deep: true,
      immediate: true,
    },
  );
</script>

<style scoped lang="less">
  // 内容区：实例信息（只读）与执行参数确认（只读展示）两段式布局，弹窗内自滚动
  .task-instance-executor {
    max-height: min(60vh, 560px);
    overflow-y: auto;
  }

  // 分区间距
  .task-instance-executor__section + .task-instance-executor__section {
    margin-top: 16px;
  }

  // 执行参数只读确认：上下 Tab 切换四个字段，避免纵向堆叠拥挤
  .task-instance-executor__tabs {
    margin-top: 8px;
  }

  // 分区头：主题色竖条 + 标题
  .task-instance-executor__section-title {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
    color: var(--sp-color-text-primary);
    font-size: var(--sp-font-size-body-3);
    font-weight: var(--sp-font-weight-600);

    &::before {
      content: '';
      width: 3px;
      height: 14px;
      border-radius: var(--sp-border-radius-base);
      background: var(--sp-primary-6);
    }
  }

  // 只读信息网格：两列紧凑排布，label 12px / 值 13px
  .task-instance-executor__info-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px 24px;
    padding: 12px 16px;
    background: var(--sp-color-fill-subtle);
    border-radius: var(--sp-border-radius-medium);
  }

  .task-instance-executor__info-item {
    display: flex;
    align-items: baseline;
    gap: 12px;
    min-width: 0;
  }

  .task-instance-executor__info-label {
    flex: 0 0 auto;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .task-instance-executor__info-value {
    flex: 1 1 auto;
    min-width: 0;
    color: var(--sp-color-text-primary);
    font-size: 13px;
    word-break: break-all;
  }

  // 分区说明小字：重试确认语义
  .task-instance-executor__section-hint {
    margin: -6px 0 12px;
    color: var(--sp-color-text-tertiary);
    font-size: var(--sp-font-size-caption);
  }

  // 只读展示块：重试场景不再提供输入，深底报文观感对齐任务实例日志查看器
  .task-instance-executor__readonly-block {
    max-height: 200px;
    padding: 10px 14px;
    overflow: auto;
    color: #e5e6eb; // sp-palette.less @gray-3/@dark-gray-8，深底主文字
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    line-height: 20px;
    white-space: pre-wrap;
    word-break: break-all;
    background: #1d2129; // sp-palette.less @gray-10/@dark-gray-1，深色日志底
    border-radius: var(--sp-border-radius-base);
  }
</style>
