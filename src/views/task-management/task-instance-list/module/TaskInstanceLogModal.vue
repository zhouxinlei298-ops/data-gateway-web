<template>
  <SpAModal
    v-model:open="modalVisible"
    width="min(960px, calc(100vw - 32px))"
    title-align="start"
    title="任务实例日志"
    cancel-text="关闭"
    :footer="readonlyModalFooter"
    @cancel="handleClose"
  >
    <div class="task-log-console">
      <SpASpin :spinning="instanceLoading">
        <section class="task-log-summary" aria-label="任务实例摘要">
          <header class="task-log-summary__head">
            <div class="task-log-summary__title">
              <span>任务实例</span>
              <b :title="instance.taskName || '-'">{{ instance.taskName || '-' }}</b>
              <SpATag :color="instanceStatus.color">{{ instanceStatus.label }}</SpATag>
            </div>
            <code>{{ instance.id || '-' }}</code>
          </header>
          <dl class="task-log-summary__grid">
            <div>
              <dt>RPC 类型</dt>
              <dd>{{ instance.rpcType || '-' }}</dd>
            </div>
            <div>
              <dt>请求方法</dt>
              <dd>{{ instance.requestMethod || '-' }}</dd>
            </div>
            <div>
              <dt>创建时间</dt>
              <dd>{{ instance.createdAt || '-' }}</dd>
            </div>
            <div>
              <dt>重试次数</dt>
              <dd>{{ instance.retryCount ?? 0 }} / {{ instance.maxRetries ?? '-' }}</dd>
            </div>
          </dl>
        </section>
      </SpASpin>

      <div class="task-log-workbench">
        <aside class="task-log-list" aria-label="调用记录">
          <header class="task-log-list__head">
            <div>
              <b>调用记录</b>
              <span>共 {{ logTotal }} 次</span>
            </div>
            <span v-if="errorCount" class="task-log-list__error-count">已加载 {{ errorCount }} 次异常</span>
          </header>
          <SpASpin :spinning="logLoading" class="task-log-list__spin">
            <div v-if="logs.length" class="task-log-list__body">
              <button
                v-for="log in logs"
                :key="log.id"
                type="button"
                :class="['task-log-item', logToneClass(log), { 'is-active': String(log.id) === String(selectedLog?.id) }]"
                @click="selectLog(log)"
              >
                <span class="task-log-item__top">
                  <time>{{ log.requestTime || '-' }}</time>
                  <SpATag :color="httpStatusMeta(log.responseStatus).color" :title="log.errorMessage || `请求 #${log.requestId || '-'}`">
                    {{ httpStatusMeta(log.responseStatus).label }}
                  </SpATag>
                </span>
                <span class="task-log-item__meta">
                  <label>耗时</label>
                  <span>{{ log.duration ?? '-' }} ms</span>
                  <label>IP</label>
                  <span class="task-log-item__ip" :title="log.ipAddress || '-'">{{ log.ipAddress || '-' }}</span>
                </span>
              </button>
            </div>
            <SpAEmpty v-else title="暂无调用记录" compact />
          </SpASpin>
          <footer v-if="hasMoreLogs" class="task-log-list__foot">
            <button type="button" class="task-log-list__more" :disabled="logLoading" @click="loadMoreLogs">
              加载更多
              <span>已加载 {{ logs.length }} / {{ logTotal }}</span>
            </button>
          </footer>
        </aside>

        <section class="task-log-inspector" aria-label="报文与错误检查器">
          <header class="task-log-inspector__head">
            <div>
              <span class="task-log-inspector__dot" aria-hidden="true"></span>
              <b :title="selectedLog ? `请求 #${selectedLog.requestId || selectedLog.id}` : '选择一条调用记录'">
                {{ selectedLog ? `请求 #${selectedLog.requestId || selectedLog.id}` : '选择一条调用记录' }}
              </b>
              <SpATag v-if="selectedLog" :color="httpStatusMeta(selectedLog.responseStatus).color">
                {{ httpStatusMeta(selectedLog.responseStatus).label }}
              </SpATag>
            </div>
            <span :title="inspectorMeta">{{ inspectorMeta }}</span>
          </header>

          <nav class="task-log-tabs" role="tablist" aria-label="日志报文">
            <button
              v-for="tab in logTabs"
              :key="tab.key"
              type="button"
              role="tab"
              :aria-selected="activeTab === tab.key"
              :class="{ 'is-active': activeTab === tab.key }"
              @click="activeTab = tab.key"
            >
              {{ tab.label }}
            </button>
          </nav>

          <div class="task-log-viewer">
            <header class="task-log-viewer__toolbar">
              <div>
                <span class="task-log-viewer__file-dot" aria-hidden="true"></span>
                <b>{{ activeTabMeta.fileName }}</b>
                <SpATag>只读</SpATag>
              </div>
              <div class="task-log-viewer__actions">
                <button type="button" class="task-log-viewer__action" :class="{ 'is-active': wrapLines }" @click="wrapLines = !wrapLines">
                  自动换行
                </button>
                <button type="button" class="task-log-viewer__action" :disabled="!activeContent" @click="copyActiveContent">复制</button>
                <button type="button" class="task-log-viewer__action" :disabled="!activeContent" @click="downloadActiveContent"
                  >下载</button
                >
              </div>
            </header>
            <div :class="['task-log-viewer__body', { 'is-error-content': activeTab === 'error' }]">
              <SpASpin :spinning="detailLoading">
                <div v-if="activeLines.length" :class="['task-log-code', { 'is-wrap': wrapLines }]" role="log" aria-live="polite">
                  <div v-for="line in activeLines" :key="line.number" class="task-log-code__line">
                    <span class="task-log-code__number">{{ line.number }}</span>
                    <code>{{ line.text || ' ' }}</code>
                  </div>
                </div>
                <SpAEmpty v-else title="当前报文暂无内容" compact />
              </SpASpin>
            </div>
            <footer class="task-log-viewer__foot">
              <span>{{ activeTabMeta.label }}</span>
              <span>{{ activeLines.length }} 行 · {{ contentSize }}</span>
            </footer>
          </div>
        </section>
      </div>
    </div>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';
  import { message } from 'antdv-next';
  import { useLoading } from '@sparkzxl/ui-components';
  import { getById as getTaskInstanceById } from '@/api/task-instance';
  import { getById as getTaskLogById, page } from '@/api/task-instance-log';
  import type { PageParam } from '@/types/global';
  import { readonlyModalFooter } from '@/utils/modal-footer';

  type LogViewerTab = 'requestUrl' | 'ipAddress' | 'requestHeaders' | 'requestBody' | 'responseBody' | 'error';

  interface TaskLogRow {
    id?: string | number;
    requestId?: string | number;
    requestTime?: string;
    requestMethod?: string;
    requestUrl?: string;
    ipAddress?: string;
    requestHeaders?: string;
    requestBody?: string;
    responseStatus?: number;
    responseBody?: string;
    duration?: number;
    errorCode?: string;
    errorMessage?: string;
    modelName?: string;
  }

  const props = defineProps({
    open: {
      type: Boolean,
      default: () => false,
    },
    data: {
      type: Object,
      required: false,
    },
  });

  const emit = defineEmits(['event']);
  const modalVisible = ref(props.open);
  const instance = ref<Record<string, any>>({});
  const logs = ref<TaskLogRow[]>([]);
  const selectedLog = ref<TaskLogRow | null>(null);
  const logDetail = ref<TaskLogRow | null>(null);
  const logTotal = ref(0);
  const wrapLines = ref(true);
  const activeTab = ref<LogViewerTab>('responseBody');
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryParam = ref({ instanceId: '' });
  const { loading: instanceLoading, setLoading: setInstanceLoading } = useLoading(false);
  const { loading: logLoading, setLoading: setLogLoading } = useLoading(false);
  const { loading: detailLoading, setLoading: setDetailLoading } = useLoading(false);
  let detailRequestId = 0;
  let logsRequestId = 0;

  const logTabs: Array<{ key: LogViewerTab; label: string; fileName: string }> = [
    { key: 'requestUrl', label: '请求 URL', fileName: 'request-url.txt' },
    { key: 'ipAddress', label: '请求 IP', fileName: 'request-ip.txt' },
    { key: 'requestHeaders', label: '请求头', fileName: 'request-headers.txt' },
    { key: 'requestBody', label: '请求体', fileName: 'request-body.json' },
    { key: 'responseBody', label: '响应体', fileName: 'response-body.json' },
    { key: 'error', label: '错误', fileName: 'error.txt' },
  ];

  const activeTabMeta = computed(() => logTabs.find((tab) => tab.key === activeTab.value) ?? logTabs[2]);
  const instanceStatus = computed(() => {
    const status = instance.value.status;
    if (status === 4) return { label: instance.value.statusName || '失败', color: 'error' };
    if (status === 3) return { label: instance.value.statusName || '成功', color: 'success' };
    if (status === 2) return { label: instance.value.statusName || '处理中', color: 'processing' };
    return { label: instance.value.statusName || '待处理', color: 'default' };
  });
  const errorCount = computed(() => logs.value.filter((log) => Number(log.responseStatus) >= 400 || Boolean(log.errorMessage)).length);
  const hasMoreLogs = computed(() => logs.value.length < logTotal.value);
  const activeContent = computed(() => {
    const detail = logDetail.value;
    if (!detail) return '';
    if (activeTab.value === 'error') {
      if (!detail.errorCode && !detail.errorMessage) return '';
      return [detail.errorCode ? `错误码：${detail.errorCode}` : '', detail.errorMessage ? `错误信息：${detail.errorMessage}` : '']
        .filter(Boolean)
        .join('\n');
    }
    return prettifyContent(detail[activeTab.value]);
  });
  const activeLines = computed(() => {
    if (!activeContent.value) return [];
    return activeContent.value.split('\n').map((text, index) => ({ number: index + 1, text }));
  });
  const contentSize = computed(() => formatBytes(new TextEncoder().encode(activeContent.value).length));

  const httpStatusMeta = (status?: number) => {
    if (status === undefined || status === null) return { label: '-', color: 'default' };
    if (status >= 200 && status < 300) return { label: `HTTP ${status}`, color: 'success' };
    if (status >= 300 && status < 400) return { label: `HTTP ${status}`, color: 'warning' };
    return { label: `HTTP ${status}`, color: 'error' };
  };

  /* 检查器头部元信息：方法 · 耗时 · 请求IP（IP 为调用日志字段，数据来自日志列表接口，空值不展示） */
  const inspectorMeta = computed(() => {
    const log = selectedLog.value;
    if (!log) return '';
    const parts = [log.requestMethod || '-', `${log.duration ?? '-'} ms`];
    if (log.ipAddress) {
      parts.push(log.ipAddress);
    }
    return parts.join(' · ');
  });

  const logToneClass = (log: TaskLogRow) => {
    if (Number(log.responseStatus) >= 400 || log.errorMessage) return 'is-error';
    if (Number(log.responseStatus) >= 300) return 'is-warning';
    return 'is-success';
  };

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

  const clearSelection = () => {
    selectedLog.value = null;
    logDetail.value = null;
    activeTab.value = 'responseBody';
  };

  const selectLog = async (log: TaskLogRow) => {
    const requestId = ++detailRequestId;
    selectedLog.value = log;
    logDetail.value = null;
    setDetailLoading(true);
    try {
      const detail = await getTaskLogById({ id: log.id as string | number });
      if (requestId !== detailRequestId) return;
      logDetail.value = { ...log, ...detail };
      if (detail?.errorMessage || detail?.errorCode) {
        activeTab.value = 'error';
      } else if (detail?.responseBody) {
        activeTab.value = 'responseBody';
      } else if (detail?.requestBody) {
        activeTab.value = 'requestBody';
      } else {
        activeTab.value = 'requestHeaders';
      }
    } catch {
      if (requestId === detailRequestId) {
        logDetail.value = { ...log };
        await message.error('加载调用日志详情失败');
      }
    } finally {
      setDetailLoading(false);
    }
  };

  const fetchLogs = async (append = false) => {
    const requestId = ++logsRequestId;
    if (!queryParam.value.instanceId) {
      logs.value = [];
      logTotal.value = 0;
      clearSelection();
      return;
    }
    setLogLoading(true);
    try {
      const pageData = await page(pageParam.value, queryParam.value);
      if (requestId !== logsRequestId) return;
      const nextRecords = pageData.records || [];
      logs.value = append ? [...logs.value, ...nextRecords] : nextRecords;
      logTotal.value = Number.parseInt(pageData.total, 10) || 0;
      if (logs.value.length) {
        const nextLog = logs.value.find((log) => String(log.id) === String(selectedLog.value?.id)) ?? logs.value[0];
        if (String(nextLog.id) !== String(selectedLog.value?.id)) {
          await selectLog(nextLog);
        }
      } else {
        clearSelection();
      }
    } catch {
      if (requestId === logsRequestId) {
        message.error('加载调用记录失败');
      }
    } finally {
      if (requestId === logsRequestId) {
        setLogLoading(false);
      }
    }
  };

  const fetchInstance = async (data: any) => {
    if (!data?.id) {
      instance.value = {};
      return;
    }
    setInstanceLoading(true);
    try {
      instance.value = { ...data, ...(await getTaskInstanceById({ id: data.id })) };
    } catch {
      instance.value = { ...data };
      message.error('加载任务实例摘要失败');
    } finally {
      setInstanceLoading(false);
    }
  };

  const initData = async (data: any) => {
    if (!data?.id) return;
    queryParam.value = { instanceId: String(data.id) };
    pageParam.value = { current: 1, size: 10 };
    logs.value = [];
    logTotal.value = 0;
    clearSelection();
    await Promise.all([fetchInstance(data), fetchLogs()]);
  };

  const loadMoreLogs = () => {
    pageParam.value = { ...pageParam.value, current: pageParam.value.current + 1 };
    return fetchLogs(true);
  };

  const copyActiveContent = async () => {
    if (!activeContent.value) return;
    try {
      await navigator.clipboard.writeText(activeContent.value);
      message.success('已复制当前内容');
    } catch {
      message.error('复制失败，请手动选择文本');
    }
  };

  const downloadActiveContent = () => {
    if (!activeContent.value) return;
    const blob = new Blob([activeContent.value], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = activeTabMeta.value.fileName;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleClose = () => {
    instance.value = {};
    logs.value = [];
    logTotal.value = 0;
    clearSelection();
    emit('event', 'close', false);
  };

  watch(
    () => [props.open, props.data?.id],
    async ([open]) => {
      modalVisible.value = props.open;
      if (open) {
        await initData(props.data);
      }
    },
    { immediate: true },
  );
</script>

<style scoped lang="less">
  .task-log-console {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .task-log-summary {
    flex: 0 0 auto;
    padding: 12px 14px;
    border: 1px solid var(--sp-color-border-weak);
    border-radius: var(--sp-border-radius-large);
    background: var(--sp-color-surface-container);
  }

  .task-log-summary__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 10px;
  }

  .task-log-summary__title {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .task-log-summary__title > span:first-child {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .task-log-summary__title b {
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-size: 14px;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .task-log-summary__head > code {
    flex: 0 0 auto;
    color: var(--sp-color-text-tertiary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 11px;
  }

  .task-log-summary__grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px 18px;
    margin: 0;
  }

  .task-log-summary__grid div {
    min-width: 0;
  }

  .task-log-summary__grid dt {
    color: var(--sp-color-text-tertiary);
    font-size: 11px;
    line-height: 16px;
  }

  .task-log-summary__grid dd {
    margin: 2px 0 0;
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-size: 12px;
    line-height: 18px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .task-log-workbench {
    display: grid;
    grid-template-columns: 292px minmax(0, 1fr);
    gap: 12px;
    align-items: start;
    min-width: 0;
  }

  .task-log-list,
  .task-log-viewer {
    overflow: hidden;
    border: 1px solid var(--sp-color-border-weak);
    border-radius: var(--sp-border-radius-large);
    background: var(--sp-color-surface-container);
  }

  .task-log-list {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .task-log-list__head {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 10px 12px;
    border-bottom: 1px solid var(--sp-color-border-weak);
  }

  .task-log-list__head b,
  .task-log-list__head span {
    display: block;
  }

  .task-log-list__head b {
    color: var(--sp-color-text-primary);
    font-size: 12px;
  }

  .task-log-list__head div span {
    color: var(--sp-color-text-tertiary);
    font-size: 11px;
  }

  .task-log-list__error-count {
    padding: 1px 6px;
    border-radius: var(--sp-border-radius-base);
    color: var(--sp-color-danger-action);
    background: var(--sp-danger-1);
    font-size: 11px;
  }

  .task-log-list__spin {
    display: block;
    width: 100%;

    :deep(.ant-spin-container) {
      width: 100%;
    }
  }

  .task-log-list__body {
    max-height: 280px;
    padding: 8px;
    overflow-y: auto;
  }

  .task-log-item {
    display: flex;
    flex-direction: column;
    gap: 3px;
    width: 100%;
    margin: 0 0 6px;
    padding: 8px 9px;
    border: 1px solid var(--sp-color-border-weak);
    border-radius: var(--sp-border-radius-base);
    color: var(--sp-color-text-secondary);
    font: inherit;
    text-align: left;
    background: var(--sp-color-surface-container);
    cursor: pointer;

    &:hover {
      border-color: var(--sp-color-border-default);
      background: var(--sp-color-fill-subtle);
    }

    &.is-active {
      border-color: var(--sp-color-structure-brand);
      background: var(--sp-primary-soft);
    }
  }

  .task-log-item__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .task-log-item__top time {
    color: var(--sp-color-text-primary);
    font-size: 12px;
  }

  .task-log-item__meta {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .task-log-item__meta label {
    flex: 0 0 auto;
    color: var(--sp-color-text-tertiary);
    font-size: 11px;
  }

  .task-log-item__meta span {
    color: var(--sp-color-text-secondary);
    font-size: 11px;
  }

  .task-log-item__meta .task-log-item__ip {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* 耗时为中性度量恒用次要色；失败信号仅由状态 tag 承担 */
  .task-log-list__foot {
    display: flex;
    flex: 0 0 auto;
    justify-content: center;
    padding: 6px 8px;
    border-top: 1px solid var(--sp-color-border-weak);
  }

  .task-log-list__more {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 28px;
    padding: 0 10px;
    border: 0;
    border-radius: var(--sp-border-radius-base);
    color: var(--sp-color-text-brand);
    font: inherit;
    font-size: 11px;
    background: transparent;
    cursor: pointer;

    &:hover:not(:disabled) {
      background: var(--sp-primary-soft);
    }

    &:disabled {
      color: var(--sp-color-text-quaternary);
      cursor: not-allowed;
    }

    span {
      color: var(--sp-color-text-tertiary);
    }
  }

  .task-log-inspector {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .task-log-inspector__head {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 36px;
    padding: 0 2px;
  }

  .task-log-inspector__head > div {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 7px;
    min-width: 0;
  }

  .task-log-inspector__head b {
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-size: 13px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .task-log-inspector__head > span {
    flex: 0 0 auto;
    color: var(--sp-color-text-tertiary);
    font-size: 11px;
  }

  .task-log-inspector__dot,
  .task-log-viewer__file-dot {
    flex: 0 0 auto;
    border-radius: 50%;
    background: var(--sp-color-strong-success);
  }

  .task-log-inspector__dot {
    width: 7px;
    height: 7px;
  }

  .task-log-tabs {
    display: flex;
    flex: 0 0 auto;
    gap: 18px;
    padding: 0 10px;
    border-bottom: 1px solid var(--sp-color-border-weak);
  }

  .task-log-tabs button {
    position: relative;
    padding: 8px 1px 7px;
    border: 0;
    color: var(--sp-color-text-secondary);
    font: inherit;
    font-size: 12px;
    background: transparent;
    cursor: pointer;

    &.is-active {
      color: var(--sp-color-text-brand);
      font-weight: 600;

      &::after {
        position: absolute;
        right: 0;
        bottom: -1px;
        left: 0;
        height: 2px;
        content: '';
        background: var(--sp-color-structure-brand);
      }
    }
  }

  .task-log-viewer {
    display: flex;
    flex-direction: column;
    min-width: 0;

    // 详情区（报文查看器）深色化：观感对齐 AUW 用户编辑的代码区；
    // 两仓均无现成深色代码块先例，取同源调色板 sp-palette.less 深档写死
    border-color: #272e3b; // sp-palette.less @gray-9/@dark-gray-2，深底分隔线
    background: #1d2129; // sp-palette.less @gray-10/@dark-gray-1，深色日志底
  }

  .task-log-viewer__toolbar {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 12px;
    border-bottom: 1px solid #272e3b; // sp-palette.less @gray-9/@dark-gray-2
    background: #1d2129; // sp-palette.less @gray-10/@dark-gray-1，与查看区同底
  }

  .task-log-viewer__toolbar > div {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .task-log-viewer__actions {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 4px;
  }

  .task-log-viewer__file-dot {
    width: 8px;
    height: 8px;
  }

  .task-log-viewer__toolbar b {
    overflow: hidden;
    color: #e5e6eb; // sp-palette.less @gray-3/@dark-gray-8，深底主文字
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 11px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .task-log-viewer__action {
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

  .task-log-viewer__body {
    max-height: 280px;
    overflow: auto;
    background: #1d2129; // sp-palette.less @gray-10/@dark-gray-1，深色报文底
  }

  .task-log-code {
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

  .task-log-viewer__body.is-error-content .task-log-code code {
    color: #f54e4e; // sp-palette.less @dark-red-5，深底错误文字
  }

  .task-log-code__line {
    display: grid;
    grid-template-columns: 42px minmax(0, 1fr);
    gap: 10px;
    min-height: 20px;
    padding: 0 14px 0 0;

    &:hover {
      background: #272e3b; // sp-palette.less @gray-9/@dark-gray-2，深底行 hover
    }
  }

  .task-log-code__number {
    padding-right: 8px;
    color: #86909c; // sp-palette.less @gray-6/@dark-gray-5，深底行号
    text-align: right;
    user-select: none;
  }

  .task-log-code__line code {
    color: #e5e6eb; // sp-palette.less @gray-3/@dark-gray-8，深底代码文字
    font-family: inherit;
    white-space: pre;
  }

  .task-log-viewer__foot {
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

  @media (max-width: 900px) {
    .task-log-summary__grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .task-log-summary__url {
      grid-column: 1 / -1;
    }

    .task-log-workbench {
      grid-template-columns: minmax(0, 1fr);
    }

    .task-log-viewer__body {
      max-height: 240px;
    }
  }
</style>
