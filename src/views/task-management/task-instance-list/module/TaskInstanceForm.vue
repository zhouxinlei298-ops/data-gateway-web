<template>
  <!-- 修改任务实例两段式：①实例信息只读区（系统字段，两列紧凑） ②数据查看区（上下 Tab + 只读报文查看器） -->
  <div class="task-instance-form">
    <!-- 分区一：实例信息（只读），系统元信息不参与编辑 -->
    <div class="task-instance-form__section">
      <div class="task-instance-form__section-title">实例信息</div>
      <div class="task-instance-form__info-grid">
        <div class="task-instance-form__info-item">
          <span class="task-instance-form__info-label">任务名称</span>
          <span class="task-instance-form__info-value">{{ formModel.taskName || '-' }}</span>
        </div>
        <div class="task-instance-form__info-item">
          <span class="task-instance-form__info-label">RPC类型</span>
          <span class="task-instance-form__info-value">
            <SpATag color="magenta">{{ formModel.rpcType }}</SpATag>
          </span>
        </div>
        <div class="task-instance-form__info-item">
          <span class="task-instance-form__info-label">请求格式</span>
          <span class="task-instance-form__info-value">{{ formModel.requestFormat || '-' }}</span>
        </div>
        <div class="task-instance-form__info-item">
          <span class="task-instance-form__info-label">请求方法</span>
          <span class="task-instance-form__info-value">
            <SpStatusTag
              :value="formModel.requestMethod"
              :bordered="false"
              :map="{
                GET: { text: formModel.requestMethod, color: 'success' },
                POST: { text: formModel.requestMethod, color: 'warning' },
                PUT: { text: formModel.requestMethod, color: 'processing' },
                DELETE: { text: formModel.requestMethod, color: 'error' },
              }"
            />
          </span>
        </div>
        <div class="task-instance-form__info-item">
          <span class="task-instance-form__info-label">重试次数</span>
          <span class="task-instance-form__info-value">{{ formModel.retryCount }}</span>
        </div>
        <div class="task-instance-form__info-item">
          <span class="task-instance-form__info-label">状态</span>
          <span class="task-instance-form__info-value">
            <SpStatusTag
              :value="formModel.status"
              :map="{
                '1': { text: formModel.statusName, color: 'default' },
                '2': { text: formModel.statusName, color: 'success' },
                '3': { text: formModel.statusName, color: 'processing' },
                '4': { text: formModel.statusName, color: 'error' },
              }"
            />
          </span>
        </div>
      </div>
    </div>
    <!-- 分区二：数据查看（仅查看），六个数据字段上下 Tab 切换 + 只读报文查看器
         （就地复刻任务实例日志查看器：深色代码块 + 自动换行/复制/下载，无共享文件） -->
    <div class="task-instance-form__section">
      <div class="task-instance-form__section-title">数据查看</div>
      <SpATabs v-model:active-key="activeDataTab" class="task-instance-form__tabs" :items="dataTabs">
        <template #contentRender="{ item }">
          <div class="task-instance-form__viewer">
            <header class="task-instance-form__viewer-toolbar">
              <div>
                <span class="task-instance-form__viewer-dot" aria-hidden="true"></span>
                <b :title="item.fileName">{{ item.fileName }}</b>
                <SpATag>只读</SpATag>
              </div>
              <div class="task-instance-form__viewer-actions">
                <button
                  type="button"
                  class="task-instance-form__viewer-action"
                  :class="{ 'is-active': wrapLines }"
                  @click="wrapLines = !wrapLines"
                >
                  自动换行
                </button>
                <button type="button" class="task-instance-form__viewer-action" :disabled="!activeDataContent" @click="copyActiveData">
                  复制
                </button>
                <button type="button" class="task-instance-form__viewer-action" :disabled="!activeDataContent" @click="downloadActiveData">
                  下载
                </button>
              </div>
            </header>
            <div class="task-instance-form__viewer-body">
              <div
                v-if="activeDataLines.length"
                :class="['task-instance-form__code', { 'is-wrap': wrapLines }]"
                role="log"
                aria-live="polite"
              >
                <div v-for="line in activeDataLines" :key="line.number" class="task-instance-form__code-line">
                  <span class="task-instance-form__code-number">{{ line.number }}</span>
                  <code>{{ line.text || ' ' }}</code>
                </div>
              </div>
              <SpAEmpty v-else title="当前数据暂无内容" compact />
            </div>
            <footer class="task-instance-form__viewer-foot">
              <span>{{ item.hint }}</span>
              <span>{{ activeDataLines.length }} 行 · {{ activeDataSize }}</span>
            </footer>
          </div>
        </template>
      </SpATabs>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { message } from 'antdv-next';
  import { getById } from '@/api/task-instance';
  import { useLoading } from '@sparkzxl/ui-components';
  import { formatDate } from '@/utils/tools';

  const props = defineProps<{
    data?: Record<string, any>;
  }>();

  const generateFormModel = () => ({
    id: null,
    month: formatDate(new Date(), 'YYYY-MM-DD'),
    taskId: null,
    taskName: null,
    rpcType: null,
    requestUrl: null,
    requestFormat: null,
    requestMethod: null,
    requestHeaders: '',
    sourceData: '',
    sourceDecryptData: '',
    targetData: '',
    targetDecryptData: '',
    retryCount: 0,
    status: 0,
    statusName: null,
  });

  const formModel = ref<any>(generateFormModel());
  const { loading: submitting, setLoading } = useLoading(false);

  // ===== 数据查看器（仅查看）：就地复刻任务实例日志的报文查看器（不新建共享文件） =====
  type DataViewerTab = 'requestUrl' | 'sourceData' | 'sourceDecryptData' | 'targetData' | 'requestHeaders' | 'targetDecryptData';

  const activeDataTab = ref<DataViewerTab>('sourceData');
  const dataTabs: Array<{ key: DataViewerTab; label: string; fileName: string; hint: string }> = [
    { key: 'requestUrl', label: '请求 URL', fileName: 'request-url.txt', hint: '实例请求的目标地址' },
    { key: 'sourceData', label: '源数据', fileName: 'source-data.json', hint: 'JSON 格式的请求源数据' },
    { key: 'sourceDecryptData', label: '源解密数据', fileName: 'source-decrypt-data.json', hint: 'JSON 格式的源解密数据' },
    { key: 'targetData', label: '目标数据', fileName: 'target-data.json', hint: 'JSON 格式的响应目标数据' },
    { key: 'requestHeaders', label: '目标请求Header', fileName: 'request-headers.txt', hint: 'JSON 格式的请求头键值对' },
    { key: 'targetDecryptData', label: '目标解密数据', fileName: 'target-decrypt-data.json', hint: 'JSON 格式的目标解密数据' },
  ];
  const wrapLines = ref(true);

  const prettifyContent = (value: unknown) => {
    const text = String(value ?? '').trim();
    if (!text) return '';
    try {
      return JSON.stringify(JSON.parse(text), null, 2);
    } catch {
      return text;
    }
  };

  const formatBytes = (bytes: number) => {
    if (!bytes) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  };

  const activeDataContent = computed(() => prettifyContent(formModel.value[activeDataTab.value]));
  const activeDataLines = computed(() => {
    if (!activeDataContent.value) return [];
    return activeDataContent.value.split('\n').map((text, index) => ({ number: index + 1, text }));
  });
  const activeDataSize = computed(() => formatBytes(new TextEncoder().encode(activeDataContent.value).length));

  const copyActiveData = async () => {
    if (!activeDataContent.value) return;
    try {
      await navigator.clipboard.writeText(activeDataContent.value);
      message.success('已复制当前内容');
    } catch {
      message.error('复制失败，请手动选择文本');
    }
  };

  const downloadActiveData = () => {
    if (!activeDataContent.value) return;
    const blob = new Blob([activeDataContent.value], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = dataTabs.find((tab) => tab.key === activeDataTab.value)?.fileName || 'task-instance-data.txt';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const initFormData = async () => {
    const data = props.data;
    if (!data) return;

    if (data.id !== undefined && data.id !== null) {
      try {
        setLoading(true);
        const result = await getById({ id: data.id });
        formModel.value = {
          ...generateFormModel(),
          ...result,
          requestHeaders: result.requestHeaders || '',
          sourceData: result.sourceData || '',
          sourceDecryptData: result.sourceDecryptData || '',
          targetData: result.targetData || '',
          targetDecryptData: result.targetDecryptData || '',
          retryCount: result.retryCount || 0,
          status: result.status || 0,
        };
      } catch (error) {
        message.error('获取任务实例数据失败');
        console.error('Error fetching task instance data:', error);
        formModel.value = { ...data };
      } finally {
        setLoading(false);
      }
    } else {
      formModel.value = { ...data };
    }
  };

  // 修改任务实例已改为仅查看：五个数据字段全部只读，保存无意义；
  // 保留薄壳 TaskInstanceEditModal 依赖的 validateAndSubmit 形态，恒返回 false 不触发保存链路
  const validateAndSubmit = async () => false;

  onMounted(initFormData);

  defineExpose({ validateAndSubmit, submitting });
</script>

<style scoped lang="less">
  // 内容区：实例信息（只读）与编辑区（可编辑）两段式布局，弹窗内自滚动
  .task-instance-form {
    max-height: min(60vh, 560px);
    overflow-y: auto;
  }

  // 分区间距
  .task-instance-form__section + .task-instance-form__section {
    margin-top: 16px;
  }

  // 分区头：主题色竖条 + 标题
  .task-instance-form__section-title {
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
  .task-instance-form__info-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px 24px;
    padding: 12px 16px;
    background: var(--sp-color-fill-subtle);
    border-radius: var(--sp-border-radius-medium);
  }

  .task-instance-form__info-item {
    display: flex;
    align-items: baseline;
    gap: 12px;
    min-width: 0;
  }

  .task-instance-form__info-label {
    flex: 0 0 auto;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .task-instance-form__info-value {
    flex: 1 1 auto;
    min-width: 0;
    color: var(--sp-color-text-primary);
    font-size: 13px;
    word-break: break-all;
  }

  // ===== 数据查看 Tabs + 只读报文查看器（就地复刻任务实例日志查看器） =====
  // 深色配方：两仓均无现成深色代码块先例，取同源调色板 sp-palette.less 深档写死
  .task-instance-form__tabs {
    min-width: 0;
  }

  .task-instance-form__viewer {
    overflow: hidden;
    border: 1px solid #272e3b; // sp-palette.less @gray-9/@dark-gray-2，深底分隔线
    border-radius: var(--sp-border-radius-large);
    background: #1d2129; // sp-palette.less @gray-10/@dark-gray-1，深色日志底
  }

  .task-instance-form__viewer-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 12px;
    border-bottom: 1px solid #272e3b; // sp-palette.less @gray-9/@dark-gray-2
    background: #1d2129; // sp-palette.less @gray-10/@dark-gray-1，与查看区同底
  }

  .task-instance-form__viewer-toolbar > div {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .task-instance-form__viewer-dot {
    flex: 0 0 auto;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--sp-color-strong-success);
  }

  .task-instance-form__viewer-toolbar b {
    overflow: hidden;
    color: #e5e6eb; // sp-palette.less @gray-3/@dark-gray-8，深底主文字
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 11px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .task-instance-form__viewer-actions {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 4px;
  }

  .task-instance-form__viewer-action {
    height: 24px;
    padding: 0 8px;
    border: 0;
    border-radius: var(--sp-border-radius-base);
    color: #c9cdd4; // sp-palette.less @gray-4/@dark-gray-7，深底次级文字
    font: inherit;
    font-size: 11px;
    background: transparent;
    cursor: pointer;

    &:hover:not(:disabled) {
      color: #f2f3f5; // sp-palette.less @gray-2/@dark-gray-9
      background: #272e3b; // sp-palette.less @gray-9/@dark-gray-2
    }

    &.is-active {
      color: #f2f3f5;
      background: #272e3b;
    }

    &:disabled {
      color: #4e5969; // sp-palette.less @gray-8/@dark-gray-3，深底禁用文字
      cursor: not-allowed;
    }
  }

  .task-instance-form__viewer-body {
    max-height: 280px;
    overflow: auto;
    background: #1d2129; // sp-palette.less @gray-10/@dark-gray-1，深色报文底
  }

  .task-instance-form__code {
    min-width: max-content;
    padding: 8px 0;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    line-height: 20px;

    &.is-wrap {
      min-width: 100%;

      code {
        white-space: pre-wrap;
        word-break: break-all;
      }
    }
  }

  .task-instance-form__code-line {
    display: grid;
    grid-template-columns: 42px minmax(0, 1fr);
    gap: 10px;
    min-height: 20px;
    padding: 0 14px 0 0;

    &:hover {
      background: #272e3b; // sp-palette.less @gray-9/@dark-gray-2，深底行 hover
    }
  }

  .task-instance-form__code-number {
    padding-right: 8px;
    color: #86909c; // sp-palette.less @gray-6/@dark-gray-5，深底行号
    text-align: right;
    user-select: none;
  }

  .task-instance-form__code-line code {
    color: #e5e6eb; // sp-palette.less @gray-3/@dark-gray-8，深底代码文字
    font-family: inherit;
    white-space: pre;
  }

  .task-instance-form__viewer-foot {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 5px 12px 6px;
    border-top: 1px solid #272e3b; // sp-palette.less @gray-9/@dark-gray-2
    color: #86909c; // sp-palette.less @gray-6/@dark-gray-5，深底状态栏文字
    font-size: 11px;
  }
</style>
