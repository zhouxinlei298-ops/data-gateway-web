<template>
  <SpAModal
    v-model:open="modalVisible"
    width="min(1180px, calc(100vw - 32px))"
    title="工作流实例详情"
    :styles="{ body: { padding: '0' } }"
    cancel-text="关闭"
    :footer="readonlyModalFooter"
    @cancel="closeDetailModal"
  >
    <SpASpin :spinning="loading" class="workflow-detail-spin">
      <div class="workflow-detail">
        <template v-if="detailData.instance">
          <!-- C3 顶部摘要条：实例编号 + 工作流名 + 状态胶囊 + 触发时间 + 总耗时（共用 DetailSummaryHeader） -->
          <DetailSummaryHeader
            :title="detailData.instance.businessObjectName || detailData.instance.workflowKey || '-'"
            :description="summaryDescription"
            :status-label="detailData.instance.statusName || detailData.instance.status || '-'"
            :status-color="getStatusColor(detailData.instance.status)"
            :stats="summaryStats"
          />

          <section class="workflow-section">
            <div class="workflow-section__header">
              <div>
                <div class="workflow-section__title">任务状态机跟踪</div>
                <div class="workflow-section__desc">按节点运行状态展示当前工作流实例在任务状态机中的位置</div>
              </div>
              <SpATag v-if="currentNodeText" color="processing">{{ currentNodeText }}</SpATag>
            </div>
            <div class="state-machine">
              <div v-for="item in stateMachineItems" :key="item.status" class="state-machine__item" :class="item.className">
                <div class="state-machine__dot">{{ item.count }}</div>
                <div class="state-machine__body">
                  <div class="state-machine__name">{{ item.name }}</div>
                  <div class="state-machine__code">{{ item.status }}</div>
                </div>
              </div>
            </div>
          </section>

          <!-- C3 返工：节点执行时间线与节点日志合并为 Tabs，避免纵向过长；点击时间线节点自动切到节点日志 -->
          <section class="workflow-section workflow-section--last">
            <SpATabs v-model:active-key="detailTabActive" :items="detailTabs">
              <template #contentRender="{ item }">
                <template v-if="item.key === 'timeline'">
                  <div class="workflow-tab-desc">按工作流顺序展示节点状态、耗时、失败原因和任务实例；点击节点查看入出参与日志</div>
                  <!-- 节点过多时的状态过滤 chips（计数来自现有状态统计） -->
                  <div v-if="nodeInstances.length > 3" class="node-filter" role="group" aria-label="按状态过滤节点">
                    <button
                      type="button"
                      class="node-filter__chip"
                      :class="{ 'is-active': timelineFilter === 'ALL' }"
                      @click="timelineFilter = 'ALL'"
                    >
                      全部 {{ nodeInstances.length }}
                    </button>
                    <button
                      v-for="filter in statusFilters"
                      :key="filter.status"
                      type="button"
                      class="node-filter__chip"
                      :class="[filter.tone ? `is-${filter.tone}` : '', { 'is-active': timelineFilter === filter.status }]"
                      :disabled="filter.count === 0"
                      @click="timelineFilter = filter.status"
                    >
                      {{ filter.label }} {{ filter.count }}
                    </button>
                  </div>
                  <div v-if="filteredNodeInstances.length > 0" class="node-timeline">
                    <div
                      v-for="(node, index) in filteredNodeInstances"
                      :id="`node-item-${node.nodeKey}`"
                      :key="node.id ?? `${node.nodeKey || 'node'}-${index}`"
                      class="node-timeline__item"
                      :class="[
                        `node-timeline__item--${String(node.status || '').toLowerCase()}`,
                        { 'is-selected': selectedNodeKey === node.nodeKey, 'is-located': locatedNodeKey === node.nodeKey },
                      ]"
                      @click="selectNode(node)"
                    >
                      <div class="node-timeline__marker">{{ index + 1 }}</div>
                      <div class="node-timeline__content">
                        <div class="node-timeline__top">
                          <div class="node-timeline__title">
                            <div class="node-timeline__name">{{ node.nodeName || node.nodeKey || '-' }}</div>
                            <div class="node-timeline__sub"> 任务类型：{{ node.nodeTypeName || '-' }} </div>
                          </div>
                          <div class="node-timeline__actions" @click.stop>
                            <SpATag :color="getStatusColor(node.status)">{{ getNodeStatusName(node) }}</SpATag>
                            <SpAButton
                              size="small"
                              type="text"
                              :disabled="getTaskInstanceIds(node).length === 0"
                              @click="viewTaskInstances(node)"
                            >
                              查看任务实例({{ getTaskInstanceIds(node).length }})
                            </SpAButton>
                          </div>
                        </div>
                        <div class="node-timeline__meta">
                          <span>开始：{{ node.startedAt || '-' }}</span>
                          <span>结束：{{ node.finishedAt || '-' }}</span>
                          <span>耗时：{{ getNodeDuration(node) }}</span>
                          <span>任务实例数：{{ getTaskInstanceIds(node).length }}</span>
                        </div>
                        <div v-if="node.errorMessage" class="node-timeline__error">{{ node.errorMessage }}</div>
                      </div>
                    </div>
                  </div>
                  <SpAEmpty v-else-if="nodeInstances.length === 0" description="暂无节点实例" />
                  <SpAEmpty v-else description="当前状态下暂无节点" />
                </template>
                <template v-else>
                  <!-- 节点日志：选中节点的入出参摘要（深色只读查看器，对齐 A1 日志规格） -->
                  <div v-if="selectedNode" class="workflow-log-panel">
                    <div class="workflow-log__actions">
                      <span class="workflow-tab-desc"> 节点「{{ selectedNode.nodeName || selectedNode.nodeKey }}」的入出参摘要 </span>
                      <SpATag v-if="selectedTaskInstanceId" color="processing">实例 {{ selectedTaskInstanceId }}</SpATag>
                      <SpAButton v-if="selectedTaskInstanceId" size="small" @click="openFullTaskLog">查看完整调用日志</SpAButton>
                    </div>
                    <SpASpin :spinning="logLoading" class="workflow-log-spin">
                      <div class="workflow-log-grid">
                        <DarkCodeViewer
                          class="workflow-log-viewer"
                          :content="requestPreview"
                          file-name="request-source.json"
                          footer-text="入参摘要（源解密数据）"
                          :tone="isFailedNode ? 'error' : 'default'"
                          empty-text="该节点暂无入参数据"
                        />
                        <DarkCodeViewer
                          class="workflow-log-viewer"
                          :content="responsePreview"
                          file-name="response-target.json"
                          footer-text="出参摘要（目标数据）"
                          empty-text="该节点暂无出参数据"
                        />
                      </div>
                    </SpASpin>
                  </div>
                  <SpAEmpty v-else description="在上方时间线点击节点后，可查看该节点的入出参与日志" />
                </template>
              </template>
            </SpATabs>
          </section>
        </template>
        <SpAEmpty v-else description="暂无实例详情" />
      </div>
    </SpASpin>

    <!-- C3 完整调用日志：复用 A1 任务实例日志弹窗载体（#16 日志区只做摘要，完整报文进 A1 弹窗） -->
    <TaskInstanceLogModal :data="{ id: selectedTaskInstanceId }" :open="taskLogVisible" @event="handleTaskLogEvent" />

    <SpAModal
      v-model:open="taskInstanceListVisible"
      width="min(980px, calc(100vw - 32px))"
      :title="taskInstanceModalTitle"
      :footer="false"
      @cancel="closeTaskInstanceList"
    >
      <SpATable :columns="taskInstanceColumns" :data-source="selectedTaskInstances" :pagination="false" row-key="id" size="small">
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'status'">
            <SpATag :color="getStatusColor(record.status)">{{ record.statusName || record.status || '-' }}</SpATag>
          </template>
          <template v-else-if="column.dataIndex === 'finishedAt'">{{ record.finishedAt || '-' }}</template>
          <template v-else-if="column.dataIndex === 'operation'">
            <SpAButton color="primary" variant="link" size="small" @click="viewTaskInstance(record as TaskInstanceListItem)">
              查看
            </SpAButton>
          </template>
        </template>
      </SpATable>
    </SpAModal>
  </SpAModal>
</template>

<script setup lang="ts">
  import { computed, nextTick, ref, watch } from 'vue';
  import type { TableColumnsType as ColumnsType } from 'antdv-next';
  import { workflowInstanceDetail } from '@/api/workflow';
  import { getById as getTaskInstanceById } from '@/api/task-instance';
  import { useLoading } from '@sparkzxl/ui-components';
  import DetailSummaryHeader from '@/components/detail-summary/index.vue';
  import DarkCodeViewer from '@/components/dark-code-viewer/index.vue';
  import type { StatTile } from '@/components/stat-tiles/types';
  import TaskInstanceLogModal from '@/views/task-management/task-instance-list/module/TaskInstanceLogModal.vue';
  import { mapTaskInstanceList, type TaskInstanceListItem, type WorkflowNodeRecord } from './workflowTaskInstanceList';
  import { readonlyModalFooter } from '@/utils/modal-footer';

  type WorkflowStatus = 'CREATING' | 'WAITING' | 'READY' | 'RUNNING' | 'SUCCESS' | 'FAILED' | 'SKIPPED' | 'CANCELED' | string;

  interface WorkflowInstanceRecord {
    workflowInstanceId?: string;
    workflowKey?: string;
    businessKeyCode?: string;
    businessKeyName?: string;
    businessKeyValue?: string;
    businessObjectName?: string;
    status?: WorkflowStatus;
    statusName?: string;
    currentNodeKey?: string;
    startedAt?: string;
    finishedAt?: string;
    createdAt?: string;
  }

  interface WorkflowNodeInstanceRecord {
    id?: number | string;
    nodeKey?: string;
    nodeName?: string;
    nodeType?: string;
    nodeTypeName?: string;
    sourceModelCode?: string;
    sourceModelName?: string;
    status?: WorkflowStatus;
    statusName?: string;
    startedAt?: string;
    finishedAt?: string;
    errorMessage?: string;
    sort?: number;
    currentTaskInstanceId?: number | string | null;
    nodeRecords?: WorkflowNodeRecord[];
  }

  interface WorkflowDetailRecord {
    instance?: WorkflowInstanceRecord;
    nodeInstances?: WorkflowNodeInstanceRecord[];
  }

  const props = defineProps<{
    open: boolean;
    data?: {
      workflowInstanceId?: string;
    };
  }>();

  const emit = defineEmits<{
    (event: 'event', action: 'close', open: boolean): void;
    (event: 'event', action: 'viewTaskInstance', data: Record<string, unknown>): void;
  }>();

  const modalVisible = computed({
    get: () => props.open,
    set: (value: boolean) => {
      if (!value) {
        closeDetailModal();
      }
    },
  });

  const detailData = ref<WorkflowDetailRecord>({});
  const loading = ref(false);
  const taskInstanceListVisible = ref(false);
  const selectedNodeName = ref('');
  const selectedTaskInstances = ref<TaskInstanceListItem[]>([]);
  // C3：节点日志区选中态与失败定位态
  const selectedNodeKey = ref<string>('');
  const locatedNodeKey = ref<string>('');
  const selectedNodeInstance = ref<any>(null);
  const { loading: logLoading, setLoading: setLogLoading } = useLoading(false);
  const taskLogVisible = ref(false);

  const statusColorMap: Record<string, string> = {
    CREATING: 'purple',
    WAITING: 'warning',
    READY: 'cyan',
    RUNNING: 'processing',
    SUCCESS: 'success',
    FAILED: 'error',
    SKIPPED: 'default',
    CANCELED: 'default',
  };

  const statusNameMap: Record<string, string> = {
    CREATING: '创建中',
    WAITING: '等待中',
    READY: '就绪',
    RUNNING: '运行中',
    SUCCESS: '成功',
    FAILED: '失败',
    SKIPPED: '已跳过',
    CANCELED: '已取消',
  };

  const stateMachineStatusList = ['WAITING', 'READY', 'RUNNING', 'SUCCESS', 'FAILED', 'SKIPPED'] as const;

  // C3 返工：节点过多时的状态过滤（计数复用 stateCountMap）
  const timelineFilter = ref<string>('ALL');
  const statusFilters = computed(() =>
    [
      { status: 'RUNNING', label: '运行中', tone: 'primary' },
      { status: 'READY', label: '就绪', tone: 'default' },
      { status: 'SUCCESS', label: '成功', tone: 'success' },
      { status: 'FAILED', label: '失败', tone: 'danger' },
      { status: 'WAITING', label: '等待中', tone: 'warning' },
      { status: 'SKIPPED', label: '已跳过', tone: 'default' },
    ].map((f) => ({ ...f, count: stateCountMap.value[f.status] || 0 })),
  );

  const filteredNodeInstances = computed(() =>
    timelineFilter.value === 'ALL' ? nodeInstances.value : nodeInstances.value.filter((node) => node.status === timelineFilter.value),
  );

  // C3 返工：时间线与节点日志合并为 Tabs，控制当前页签
  const detailTabActive = ref<string | number>('timeline');
  const detailTabs = [
    { key: 'timeline', label: '节点执行时间线' },
    { key: 'log', label: '节点日志' },
  ];

  const nodeInstances = computed<WorkflowNodeInstanceRecord[]>(() => {
    return detailData.value.nodeInstances || [];
  });

  const nodeStats = computed(() => {
    const nodes = nodeInstances.value;
    return {
      total: nodes.length,
      active: nodes.filter((node) => node.status === 'READY' || node.status === 'RUNNING').length,
      success: nodes.filter((node) => node.status === 'SUCCESS').length,
      failed: nodes.filter((node) => node.status === 'FAILED').length,
    };
  });

  const summaryDescription = computed(() => {
    const instance = detailData.value.instance;
    if (!instance) return '';
    return `实例 ${instance.workflowInstanceId || '-'} · 工作流 ${instance.workflowKey || '-'}`;
  });

  const summaryStats = computed<StatTile[]>(() => {
    const instance = detailData.value.instance;
    const triggerAt = instance?.startedAt || instance?.createdAt || '-';
    const duration = formatDuration(instance?.startedAt, instance?.finishedAt);
    return [
      { label: '触发时间', value: triggerAt, hint: '实例开始执行时间' },
      { label: '总耗时', value: duration, hint: '开始至结束（未结束显示 —）' },
      { label: '节点总数', value: nodeStats.value.total },
      { label: '失败节点', value: nodeStats.value.failed, tone: nodeStats.value.failed > 0 ? 'danger' : 'default' },
    ];
  });

  const selectedNode = computed(() => nodeInstances.value.find((node) => node.nodeKey === selectedNodeKey.value));
  const selectedTaskInstanceId = computed(() => selectedNode.value?.currentTaskInstanceId ?? null);
  const isFailedNode = computed(() => selectedNode.value?.status === 'FAILED');

  /** 入参摘要：源解密数据优先，退化源数据 */
  const requestPreview = computed(() => {
    const detail = selectedNodeInstance.value || {};
    return prettifyContent(detail.sourceDecryptData || detail.sourceData || '');
  });

  /** 出参摘要：目标解密数据优先，退化目标数据 */
  const responsePreview = computed(() => {
    const detail = selectedNodeInstance.value || {};
    return prettifyContent(detail.targetDecryptData || detail.targetData || '');
  });

  const stateCountMap = computed<Record<string, number>>(() => {
    return nodeInstances.value.reduce<Record<string, number>>((result, node) => {
      const status = String(node.status || 'UNKNOWN');
      result[status] = (result[status] || 0) + 1;
      return result;
    }, {});
  });

  const stateMachineItems = computed(() => {
    const instanceStatus = detailData.value.instance?.status;
    return stateMachineStatusList.map((status) => {
      const count = stateCountMap.value[status] || 0;
      const active = instanceStatus === status;
      return {
        status,
        name: statusNameMap[status],
        count,
        className: {
          'state-machine__item--active': active,
          [`state-machine__item--${status.toLowerCase()}`]: true,
        },
      };
    });
  });

  const currentNodeText = computed(() => {
    const currentKey = detailData.value.instance?.currentNodeKey;
    if (currentKey) {
      const currentNode = nodeInstances.value.find((node) => node.nodeKey === currentKey);
      const currentName = currentNode?.nodeName || currentKey;
      return currentName === currentKey ? `当前节点：${currentKey}` : `当前节点：${currentName}`;
    }
    if (detailData.value.instance?.status === 'SUCCESS') {
      return '实例已完成';
    }
    if (detailData.value.instance?.status === 'FAILED') {
      return '实例失败';
    }
    return '';
  });

  const taskInstanceModalTitle = computed(() => {
    return selectedNodeName.value ? `${selectedNodeName.value} - 任务实例列表` : '任务实例列表';
  });

  const getStatusColor = (status?: WorkflowStatus) => {
    return statusColorMap[String(status || '')] || 'default';
  };

  const getNodeStatusName = (record: WorkflowNodeInstanceRecord) => {
    return record.statusName || statusNameMap[String(record.status)] || record.status || '-';
  };

  /** 节点耗时：startedAt~finishedAt（未结束显示 —） */
  const getNodeDuration = (node: WorkflowNodeInstanceRecord) => formatDuration(node.startedAt, node.finishedAt);

  /** 时间口径统一：入参为 yyyy-MM-dd HH:mm:ss 字符串，运行中（无结束时间）显示 — */
  function formatDuration(startedAt?: string, finishedAt?: string) {
    if (!startedAt || !finishedAt) return '—';
    const start = new Date(startedAt.replace(/-/g, '/')).getTime();
    const end = new Date(finishedAt.replace(/-/g, '/')).getTime();
    if (Number.isNaN(start) || Number.isNaN(end) || end < start) return '—';
    const diffMs = end - start;
    if (diffMs < 1000) return `${diffMs} ms`;
    const totalSeconds = Math.round(diffMs / 1000);
    if (totalSeconds < 60) return `${totalSeconds}s`;
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    if (minutes < 60) return `${minutes}m${String(seconds).padStart(2, '0')}s`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h${String(minutes % 60).padStart(2, '0')}m`;
  }

  const prettifyContent = (value: unknown) => {
    const text = String(value ?? '').trim();
    if (!text) return '';
    try {
      return JSON.stringify(JSON.parse(text), null, 2);
    } catch {
      return text;
    }
  };

  const getTaskInstanceIds = (record: WorkflowNodeInstanceRecord) => {
    if (!Array.isArray(record?.nodeRecords)) {
      return [];
    }
    return record.nodeRecords
      .map((nodeRecord) => nodeRecord.taskInstanceId)
      .filter((id): id is number | string => id !== null && id !== undefined);
  };

  const taskInstanceColumns: ColumnsType = [
    { title: '序号', dataIndex: 'index', width: 80 },
    { title: '任务节点', dataIndex: 'nodeName', width: 220 },
    { title: '任务实例ID', dataIndex: 'id' },
    {
      title: '状态',
      dataIndex: 'status',
      width: 120,
    },
    {
      title: '完成时间',
      dataIndex: 'finishedAt',
      width: 180,
    },
    {
      title: '操作',
      dataIndex: 'operation',
      align: 'center',
      width: 100,
    },
  ];

  /** 节点日志：拉取节点当前任务实例详情，展示入出参摘要（拉取失败静默降级为空态） */
  const loadNodeLog = async (node: WorkflowNodeInstanceRecord) => {
    selectedNodeInstance.value = null;
    const taskInstanceId = node.currentTaskInstanceId;
    if (taskInstanceId === null || taskInstanceId === undefined) return;
    setLogLoading(true);
    try {
      selectedNodeInstance.value = await getTaskInstanceById({ id: taskInstanceId });
    } catch {
      selectedNodeInstance.value = null;
    } finally {
      setLogLoading(false);
    }
  };

  /** 选中节点；switchToLog=true 时自动切到「节点日志」页签（时间线点击触发） */
  const selectNode = (node: WorkflowNodeInstanceRecord, switchToLog = true) => {
    selectedNodeKey.value = String(node.nodeKey || '');
    loadNodeLog(node);
    if (switchToLog) {
      detailTabActive.value = 'log';
    }
  };

  /** 失败节点自动定位：滚动到时间线中的失败节点并保持定位高亮 */
  const locateFailureNode = async () => {
    const failed = nodeInstances.value.find((node) => node.status === 'FAILED');
    const target = failed || nodeInstances.value.find((node) => node.nodeKey === detailData.value.instance?.currentNodeKey);
    if (!target?.nodeKey) return;
    locatedNodeKey.value = String(target.nodeKey);
    // 自动定位前恢复「全部」过滤，保证失败节点在时间线中可见且高亮
    timelineFilter.value = 'ALL';
    // 自动定位停留在时间线页签，保证高亮可见；日志数据已随 selectNode 预加载
    selectNode(target, false);
    await nextTick();
    document.getElementById(`node-item-${target.nodeKey}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const openFullTaskLog = () => {
    if (selectedTaskInstanceId.value === null) return;
    taskLogVisible.value = true;
  };

  const handleTaskLogEvent = (action: string, open: boolean) => {
    if (action === 'close') {
      taskLogVisible.value = Boolean(open);
    }
  };

  const loadDetail = async (workflowInstanceId?: string) => {
    if (!workflowInstanceId) {
      detailData.value = {};
      return;
    }
    loading.value = true;
    try {
      detailData.value = await workflowInstanceDetail({ workflowInstanceId });
      await locateFailureNode();
    } finally {
      loading.value = false;
    }
  };

  const viewTaskInstances = (record: WorkflowNodeInstanceRecord) => {
    const ids = getTaskInstanceIds(record);
    if (ids.length === 0) {
      return;
    }
    selectedNodeName.value = record.nodeName || record.nodeKey || '';
    selectedTaskInstances.value = mapTaskInstanceList(selectedNodeName.value, record.nodeRecords || []);
    taskInstanceListVisible.value = true;
  };

  const viewTaskInstance = (record: TaskInstanceListItem) => {
    emit('event', 'viewTaskInstance', {
      ...record,
      nodeName: selectedNodeName.value || record.nodeName,
      id: record.id,
    });
  };

  const closeTaskInstanceList = () => {
    taskInstanceListVisible.value = false;
    selectedNodeName.value = '';
    selectedTaskInstances.value = [];
  };

  const resetDetailModal = () => {
    closeTaskInstanceList();
    detailData.value = {};
    loading.value = false;
    selectedNodeKey.value = '';
    locatedNodeKey.value = '';
    timelineFilter.value = 'ALL';
    selectedNodeInstance.value = null;
    taskLogVisible.value = false;
    detailTabActive.value = 'timeline';
  };

  const closeDetailModal = () => {
    resetDetailModal();
    emit('event', 'close', false);
  };

  watch(
    () => [props.open, props.data?.workflowInstanceId] as const,
    ([open]) => {
      if (open) {
        loadDetail(props.data?.workflowInstanceId);
      } else {
        resetDetailModal();
      }
    },
    { immediate: true },
  );
</script>

<style scoped lang="less">
  .workflow-detail-spin {
    display: block;
  }

  .workflow-detail {
    max-height: 76vh;
    overflow-y: auto;
    background: var(--sp-color-fill-subtle);
  }

  .workflow-section {
    margin: 14px 18px 0;
    padding: 16px;
    background: var(--sp-color-surface-container);
    border: 1px solid var(--sp-color-border-default);
    border-radius: 6px;
  }

  .workflow-section--last {
    margin-bottom: 20px;
  }

  .workflow-section__header {
    display: flex;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 14px;
  }

  .workflow-section__title {
    color: var(--sp-color-text-primary);
    font-size: 15px;
    font-weight: 600;
    line-height: 22px;
  }

  .workflow-section__desc {
    margin-top: 2px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  /* Tab 化后节点日志的操作行：说明文案 + 实例标签 + 完整日志按钮 */
  .workflow-log__actions {
    display: flex;
    flex-wrap: wrap;
    flex: 0 0 auto;
    gap: 8px;
    align-items: center;
    margin-bottom: 12px;
  }

  /* Tab 内容区顶部说明文案（时间线 / 节点日志共用） */
  .workflow-tab-desc {
    display: block;
    margin-bottom: 12px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .workflow-tab-desc:first-child {
    margin-top: 2px;
  }

  /* 节点状态过滤 chips：节点过多时按状态收敛时间线 */
  .node-filter {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    margin-bottom: 12px;
  }

  .node-filter__chip {
    height: 26px;
    padding: 0 10px;
    border: 1px solid var(--sp-color-border-default);
    border-radius: 999px;
    color: var(--sp-color-text-secondary);
    font: inherit;
    font-size: 12px;
    background: var(--sp-color-surface-container);
    cursor: pointer;
    transition:
      color 0.2s ease,
      border-color 0.2s ease,
      background 0.2s ease;
  }

  .node-filter__chip:hover:not(:disabled) {
    color: var(--sp-color-text-brand);
    border-color: var(--sp-color-structure-brand);
  }

  .node-filter__chip.is-active {
    color: var(--sp-color-text-brand);
    font-weight: 600;
    background: var(--sp-primary-soft);
    border-color: var(--sp-color-structure-brand);
  }

  .node-filter__chip.is-danger.is-active {
    color: var(--sp-danger-6);
    border-color: var(--sp-danger-6);
  }

  .node-filter__chip.is-success.is-active {
    color: var(--sp-success-6);
    border-color: var(--sp-success-6);
  }

  .node-filter__chip:disabled {
    color: var(--sp-color-text-quaternary);
    cursor: not-allowed;
  }

  .workflow-log-spin {
    display: block;
  }

  /* 日志区双查看器：入参 / 出参并排，窄视口纵向堆叠 */
  .workflow-log-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }

  .workflow-log-viewer {
    min-width: 0;
  }

  .state-machine {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 10px;
  }

  .state-machine__item {
    position: relative;
    display: flex;
    gap: 10px;
    align-items: center;
    min-width: 0;
    min-height: 72px;
    padding: 12px;
    background: var(--sp-color-fill-subtle);
    border: 1px solid var(--sp-color-border-default);
    border-radius: 6px;
  }

  .state-machine__item::after {
    position: absolute;
    top: 50%;
    right: -10px;
    width: 10px;
    height: 1px;
    background: var(--sp-color-border-strong);
    content: '';
  }

  .state-machine__item:last-child::after {
    display: none;
  }

  .state-machine__item--active {
    border-color: rgb(var(--sp-primary-5));
    box-shadow: 0 0 0 2px rgba(var(--sp-primary-5), 0.08);
  }

  .state-machine__dot {
    display: flex;
    flex: 0 0 32px;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    color: var(--sp-color-text-secondary);
    font-weight: 600;
    background: var(--sp-color-surface-container);
    border: 1px solid var(--sp-color-border-default);
    border-radius: 50%;
  }

  /* 激活态 dot：保留语义色描边与数字，仅以 ring 光环强调（不用实心大色块，避免数字被吞） */
  .state-machine__item--active .state-machine__dot {
    box-shadow: 0 0 0 3px rgba(var(--sp-primary-5), 0.16);
  }

  .state-machine__body {
    min-width: 0;
  }

  .state-machine__name {
    color: var(--sp-color-text-primary);
    font-size: 13px;
    font-weight: 600;
    line-height: 20px;
  }

  .state-machine__code {
    margin-top: 2px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  /* 各状态语义色：等待=警示黄、就绪=青、运行=品牌蓝、成功=绿、失败=红、跳过=中性灰；
     激活态（实例当前所处状态）在语义色上再做边框与底色强化 */
  .state-machine__item--waiting {
    border-color: color-mix(in srgb, var(--sp-warning-6) 30%, transparent);
    background: color-mix(in srgb, var(--sp-warning-6) 4%, transparent);

    .state-machine__dot {
      color: var(--sp-warning-6);
      border-color: var(--sp-warning-6);
    }
  }

  .state-machine__item--ready {
    border-color: color-mix(in srgb, var(--sp-color-category-cyan) 30%, transparent);
    background: color-mix(in srgb, var(--sp-color-category-cyan) 4%, transparent);

    .state-machine__dot {
      color: var(--sp-color-category-cyan);
      border-color: var(--sp-color-category-cyan);
    }
  }

  .state-machine__item--running {
    border-color: color-mix(in srgb, var(--sp-primary-5) 35%, transparent);
    background: color-mix(in srgb, var(--sp-primary-5) 4%, transparent);

    .state-machine__dot {
      color: rgb(var(--sp-primary-5));
      border-color: rgb(var(--sp-primary-5));
    }
  }

  .state-machine__item--success {
    border-color: color-mix(in srgb, var(--sp-success-6) 30%, transparent);
    background: color-mix(in srgb, var(--sp-success-6) 4%, transparent);

    .state-machine__dot {
      color: var(--sp-success-6);
      border-color: var(--sp-success-6);
    }
  }

  .state-machine__item--failed {
    border-color: color-mix(in srgb, var(--sp-danger-6) 30%, transparent);
    background: color-mix(in srgb, var(--sp-danger-6) 4%, transparent);

    .state-machine__dot {
      color: var(--sp-danger-6);
      border-color: var(--sp-danger-6);
    }
  }

  .state-machine__item--skipped .state-machine__dot,
  .state-machine__item--canceled .state-machine__dot {
    color: var(--sp-color-text-quaternary);
    border-color: var(--sp-color-border-strong);
  }

  /* 激活态强化：当前所处状态加深边框与投影（在语义色之上） */
  .state-machine__item--waiting.state-machine__item--active {
    border-color: var(--sp-warning-6);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--sp-warning-6) 14%, transparent);
  }

  .state-machine__item--ready.state-machine__item--active {
    border-color: var(--sp-color-category-cyan);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--sp-color-category-cyan) 14%, transparent);
  }

  .state-machine__item--running.state-machine__item--active {
    border-color: rgb(var(--sp-primary-5));
    box-shadow: 0 0 0 2px rgba(var(--sp-primary-5), 0.12);
  }

  .state-machine__item--success.state-machine__item--active {
    border-color: var(--sp-success-6);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--sp-success-6) 14%, transparent);
  }

  .state-machine__item--failed.state-machine__item--active {
    border-color: var(--sp-danger-6);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--sp-danger-6) 14%, transparent);
  }

  .node-timeline {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .node-timeline__item {
    position: relative;
    display: flex;
    gap: 12px;
    min-width: 0;
    cursor: pointer;
  }

  .node-timeline__item::before {
    position: absolute;
    top: 30px;
    bottom: -18px;
    left: 17px;
    width: 1px;
    background: var(--sp-color-border-default);
    content: '';
  }

  .node-timeline__item:last-child::before {
    display: none;
  }

  .node-timeline__item--creating .node-timeline__marker {
    color: var(--sp-color-category-purple);
    border-color: var(--sp-color-category-purple);
  }

  .node-timeline__item--creating .node-timeline__content {
    background: color-mix(in srgb, var(--sp-color-category-purple) 4%, transparent);
    border-color: color-mix(in srgb, var(--sp-color-category-purple) 28%, transparent);
  }

  .node-timeline__marker {
    z-index: 1;
    display: flex;
    flex: 0 0 34px;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    margin-top: 8px;
    color: rgb(var(--sp-primary-5));
    font-size: 13px;
    font-weight: 600;
    background: var(--sp-color-surface-container);
    border: 2px solid rgb(var(--sp-primary-5));
    border-radius: 50%;
  }

  .node-timeline__item--success .node-timeline__marker {
    color: var(--sp-success-6);
    border-color: var(--sp-success-6);
  }

  .node-timeline__item--success .node-timeline__content {
    background: color-mix(in srgb, var(--sp-success-6) 4%, transparent);
    border-color: color-mix(in srgb, var(--sp-success-6) 28%, transparent);
  }

  .node-timeline__item--failed .node-timeline__marker {
    color: var(--sp-danger-6);
    border-color: var(--sp-danger-6);
  }

  .node-timeline__item--failed .node-timeline__content {
    background: color-mix(in srgb, var(--sp-danger-6) 4%, transparent);
    border-color: color-mix(in srgb, var(--sp-danger-6) 28%, transparent);
  }

  .node-timeline__item--waiting .node-timeline__marker {
    color: var(--sp-warning-6);
    border-color: var(--sp-warning-6);
  }

  .node-timeline__item--waiting .node-timeline__content {
    background: color-mix(in srgb, var(--sp-warning-6) 4%, transparent);
    border-color: color-mix(in srgb, var(--sp-warning-6) 28%, transparent);
  }

  .node-timeline__item--running .node-timeline__marker {
    color: var(--sp-color-category-cyan);
    border-color: var(--sp-color-category-cyan);
  }

  .node-timeline__item--running .node-timeline__content {
    background: color-mix(in srgb, var(--sp-color-category-cyan) 4%, transparent);
    border-color: color-mix(in srgb, var(--sp-color-category-cyan) 28%, transparent);
  }

  .node-timeline__item--skipped .node-timeline__marker,
  .node-timeline__item--canceled .node-timeline__marker {
    color: var(--sp-color-text-tertiary);
    border-color: var(--sp-color-text-tertiary);
  }

  .node-timeline__item--skipped .node-timeline__content,
  .node-timeline__item--canceled .node-timeline__content {
    background: rgba(var(--sp-color-text-tertiary), 0.04);
    border-color: rgba(var(--sp-color-text-tertiary), 0.28);
  }

  /* 选中态：日志区联动节点（primary 描边）；失败定位态（danger 外圈强调） */
  .node-timeline__item.is-selected .node-timeline__content {
    border-color: rgb(var(--sp-primary-5));
    box-shadow: 0 0 0 1px rgb(var(--sp-primary-5));
  }

  .node-timeline__item.is-located .node-timeline__content {
    border-color: var(--sp-danger-6);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--sp-danger-6) 22%, transparent);
  }

  .node-timeline__item.is-located.is-selected .node-timeline__content {
    border-color: var(--sp-danger-6);
  }

  .node-timeline__content {
    min-width: 0;
    flex: 1;
    padding: 12px;
    background: var(--sp-color-fill-subtle);
    border: 1px solid var(--sp-color-border-default);
    border-radius: 6px;
  }

  .node-timeline__top {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    justify-content: space-between;
    min-width: 0;
  }

  .node-timeline__title {
    min-width: 0;
  }

  .node-timeline__name {
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-size: 14px;
    font-weight: 600;
    line-height: 22px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .node-timeline__sub {
    margin-top: 2px;
    overflow: hidden;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .node-timeline__actions {
    display: flex;
    flex: 0 0 auto;
    gap: 8px;
    align-items: center;
  }

  .node-timeline__meta {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 16px;
    margin-top: 10px;
    color: var(--sp-color-text-secondary);
    font-size: 12px;
    line-height: 18px;
  }

  .node-timeline__error {
    margin-top: 10px;
    padding: 7px 8px;
    color: var(--sp-danger-6);
    font-size: 12px;
    line-height: 18px;
    background: color-mix(in srgb, var(--sp-danger-6) 8%, transparent);
    border-radius: 4px;
  }

  @media (max-width: 900px) {
    .state-machine {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .state-machine__item::after {
      display: none;
    }

    .workflow-log-grid {
      grid-template-columns: minmax(0, 1fr);
    }

    .node-timeline__top,
    .node-timeline__actions {
      align-items: flex-start;
      flex-direction: column;
    }
  }
</style>
