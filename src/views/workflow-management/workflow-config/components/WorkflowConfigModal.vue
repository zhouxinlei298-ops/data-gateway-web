<template>
  <SpAModal
    v-model:open="visible"
    :title="selectedWorkflowTitle"
    width="min(1120px, calc(100vw - 32px))"
    :styles="{ body: workflowBodyStyle }"
    :closable="!completeStepActive"
    destroy-on-hidden
    @cancel="closeConfigModal"
  >
    <SpASteps
      :current="activeStepIndex"
      type="panel"
      size="small"
      class="workflow-config-steps"
      :items="antdvStepItems"
      @change="handleStepChange"
    />
    <div class="workflow-config-body">
      <section class="workflow-config-main">
        <template v-if="!completeStepActive">
          <template v-if="triggerStepActive">
            <WorkflowTriggerForm
              ref="triggerFormRef"
              :data="{
                workflowId: selectedWorkflowId,
                workflowName: selectedWorkflow.workflowName,
              }"
              @saved="onTriggerSaved"
            />
          </template>
          <template v-else>
            <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
            <header v-if="activeSectionMeta" class="workflow-section-header">
              <div class="workflow-section-header__info">
                <div class="workflow-section-header__title">{{ activeItem.title }}</div>
                <div class="workflow-section-header__hint">{{ activeSectionMeta.hint }}</div>
              </div>
              <SpAButton color="primary" variant="solid" @click="addData">{{ activeSectionMeta.addLabel }}</SpAButton>
            </header>
            <SpTable
              v-model:page-param="pageParam"
              :scrollbar="true"
              :scroll="tableScroll"
              :data="tableData"
              :loading="loading"
              pagination
              :total="pageTotal"
              :config="tableConfig"
              @event="handleTableEvent"
            />
          </template>
        </template>
        <SpAResult v-else :status="completeResultStatus" :title="completeTitle" :subtitle="completeSubtitle">
          <template #extra>
            <div v-if="validationResult" class="workflow-validation-result">
              <SpAlert v-if="validationResult.errors?.length" type="error" title="需处理的问题">
                <template #description>
                  <ul class="workflow-validation-list">
                    <li v-for="item in validationResult.errors" :key="item">
                      <span class="workflow-validation-list__text">{{ item }}</span>
                      <SpAButton v-if="errorStepTarget(item)" size="small" color="primary" variant="text" @click="onJumpFromError(item)"
                        >去处理</SpAButton
                      >
                    </li>
                  </ul>
                </template>
              </SpAlert>
              <SpAlert v-if="validationResult.warnings?.length" type="warning" title="建议确认的配置">
                <template #description>
                  <ul class="workflow-validation-list">
                    <li v-for="item in validationResult.warnings" :key="item">
                      <span class="workflow-validation-list__text">{{ item }}</span>
                    </li>
                  </ul>
                </template>
              </SpAlert>
            </div>
          </template>
        </SpAResult>
      </section>
      <aside class="workflow-config-constraints" aria-label="工作流配置约束">
        <div class="workflow-constraints__header">
          <div>
            <div class="workflow-constraints__title">配置约束</div>
            <div class="workflow-constraints__hint">提交前由系统完整校验</div>
          </div>
        </div>
        <ol class="workflow-constraints__list">
          <li>
            <span class="workflow-constraints__index">01</span>
            <div>
              <strong>START 规则先行</strong>
              <p>先配置入口数据模型与业务标识，再维护后续节点与连线。</p>
            </div>
          </li>
          <li>
            <span class="workflow-constraints__index">02</span>
            <div>
              <strong>节点 Key 唯一</strong>
              <p>同一工作流内节点 Key 不得重复，节点类型决定执行语义。</p>
            </div>
          </li>
          <li>
            <span class="workflow-constraints__index">03</span>
            <div>
              <strong>连线端点有效</strong>
              <p>仅编排开启时可维护连线，两端只能选择已定义节点。</p>
            </div>
          </li>
          <li>
            <span class="workflow-constraints__index">04</span>
            <div>
              <strong>完整校验后完成</strong>
              <p>错误会阻止完成；建议项需人工确认后再提交。</p>
            </div>
          </li>
        </ol>
        <div class="workflow-constraints__state">
          <span>编排能力</span>
          <SpATag :color="orchestrationEnabled ? 'success' : 'default'">{{ orchestrationEnabled ? '已开启' : '未开启' }}</SpATag>
        </div>
      </aside>
    </div>
    <template #footer>
      <div class="workflow-config-actions">
        <span class="workflow-config-progress">{{ stepProgressText }}</span>
        <SpASpace>
          <SpAButton :disabled="activeStepIndex <= 0" @click="goToStep(activeStepIndex - 1)">上一步</SpAButton>
          <SpAButton v-if="!completeStepActive" color="primary" variant="solid" @click="goToStep(activeStepIndex + 1)">下一步</SpAButton>
          <SpAButton v-else color="primary" variant="solid" :loading="validatingConfig" @click="completeConfig">校验并启用</SpAButton>
        </SpASpace>
      </div>
    </template>
  </SpAModal>
  <SpEditModal
    v-model:open="editFormVisible"
    :title="editFormTitle"
    :data="editParam"
    :config="editFormConfig"
    @event="editModalHandleEvent"
  />
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue';
  import { useWindowSize } from '@vueuse/core';
  import type { CSSProperties } from 'vue';
  import { message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import { FormRecord, TableRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import triggerConfig from '@/pageconfig/workflow-trigger.json';
  import nodeConfig from '@/pageconfig/workflow-node.json';
  import edgeConfig from '@/pageconfig/workflow-edge.json';
  import triggerEditConfig from '../module/data-config-trigger.json';
  import nodeEditConfig from '../module/data-config-node.json';
  import edgeEditConfig from '../module/data-config-edge.json';
  import { updateWorkflowDefinitionStatus, workflowEdgeApi, workflowNodeApi, workflowTriggerApi } from '@/api/workflow';
  import WorkflowTriggerForm from './WorkflowTriggerForm.vue';

  type ConfigKey = 'trigger' | 'node' | 'edge';
  type WorkflowStepKey = ConfigKey | 'complete';

  interface WorkflowStepItem {
    key: WorkflowStepKey;
    title: string;
  }

  interface WorkflowConfigItem {
    key: ConfigKey;
    title: string;
    addTitle: string;
    editTitle: string;
    config: any;
    editConfig: any;
    api: any;
    defaults: Record<string, unknown>;
  }

  const emit = defineEmits<{
    (event: 'refresh'): void;
  }>();

  const workflowBodyStyle: CSSProperties = {
    maxHeight: 'calc(100vh - 220px)',
    overflowY: 'auto',
  };

  const childConfigItems: WorkflowConfigItem[] = [
    {
      key: 'trigger',
      title: 'START触发规则',
      addTitle: '新建触发规则',
      editTitle: '修改触发规则',
      config: triggerConfig,
      editConfig: triggerEditConfig,
      api: workflowTriggerApi,
      defaults: { triggerType: 'MODEL', triggerNodeKey: 'start', priority: 0, status: true },
    },
    {
      key: 'node',
      title: '节点定义',
      addTitle: '新建节点',
      editTitle: '修改节点',
      config: nodeConfig,
      editConfig: nodeEditConfig,
      api: workflowNodeApi,
      defaults: {
        nodeType: 'TASK',
        runMode: 'SYNC',
        failStrategy: 'CONTINUE',
        sort: 0,
        status: true,
      },
    },
    {
      key: 'edge',
      title: '节点连线',
      addTitle: '新建节点连线',
      editTitle: '修改节点连线',
      config: edgeConfig,
      editConfig: edgeEditConfig,
      api: workflowEdgeApi,
      defaults: { status: true },
    },
  ];

  const { loading, setLoading } = useLoading(false);
  const visible = ref(false);
  const activeKey = ref<WorkflowStepKey>('trigger');
  const { height: windowHeight } = useWindowSize();
  const tableScroll = computed(() => ({
    x: activeKey.value === 'node' ? 1070 : activeKey.value === 'edge' ? 930 : undefined,
    y: Math.max(220, Math.min(360, windowHeight.value - 480)),
  }));
  const queryParam = ref<Record<string, unknown>>({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const tableData = ref<any[]>([]);
  const pageTotal = ref<number>(0);
  const editFormVisible = ref(false);
  const editFormTitle = ref('');
  const editParam = ref<Record<string, unknown>>({});
  const selectedWorkflow = ref<any>();
  const nodeOptions = ref<any[]>([]);
  const triggerFormRef = ref<InstanceType<typeof WorkflowTriggerForm>>();
  const validatingConfig = ref(false);
  const validationResult = ref<any>();
  const triggerConfigured = ref(false);
  const edgeCount = ref<number | null>(null);

  const selectedWorkflowId = computed(() => selectedWorkflow.value?.id);
  const orchestrationEnabled = computed(() => Boolean(selectedWorkflow.value?.orchestrationEnabled));
  const visibleChildConfigItems = computed(() => childConfigItems.filter((item) => item.key !== 'edge' || orchestrationEnabled.value));
  const workflowSteps = computed<WorkflowStepItem[]>(() => [
    ...visibleChildConfigItems.value.map((item) => ({ key: item.key, title: item.title })),
    { key: 'complete', title: '配置完成' },
  ]);
  // steps items 的 content 字段承载动态描述（渲染层按 content ?? description 同路径取值）
  const antdvStepItems = computed(() =>
    workflowSteps.value.map(({ key, title }) => ({ key, title, content: stepDescriptions.value[key] })),
  );
  const stepDescriptions = computed<Record<WorkflowStepKey, string>>(() => ({
    trigger: triggerConfigured.value ? '已配置' : '未配置',
    node: `${nodeOptions.value.length} 个节点`,
    edge: edgeCount.value ? `${edgeCount.value} 条连线` : '待配置',
    complete: '校验后提交',
  }));
  const selectedWorkflowTitle = computed(() => {
    if (!selectedWorkflow.value) {
      return '工作流配置';
    }
    const name = selectedWorkflow.value.workflowName || selectedWorkflow.value.workflowKey;
    return `工作流配置 - ${name} v${selectedWorkflow.value.version || 1}`;
  });
  const completeResultStatus = computed(() => {
    if (!validationResult.value) {
      return 'info';
    }
    return validationResult.value.passed ? 'success' : 'error';
  });
  const completeTitle = computed(() => {
    if (!validationResult.value) {
      return '提交前校验';
    }
    return validationResult.value.passed ? '配置校验通过' : '配置校验未通过';
  });
  const completeSubtitle = computed(() => {
    if (validationResult.value?.summary) {
      return validationResult.value.summary;
    }
    return '点击完成后，系统会校验START触发规则、节点定义和连线配置';
  });
  const activeItem = computed(() => {
    if (activeKey.value === 'complete') {
      return childConfigItems[0];
    }
    if (activeKey.value === 'edge' && !orchestrationEnabled.value) {
      return visibleChildConfigItems.value[0] || childConfigItems[0];
    }
    return (
      visibleChildConfigItems.value.find((item) => item.key === activeKey.value) || visibleChildConfigItems.value[0] || childConfigItems[0]
    );
  });
  const sectionMeta: Record<'node' | 'edge', { hint: string; addLabel: string }> = {
    node: { hint: '节点按顺序执行，失败策略独立配置。', addLabel: '新增节点' },
    edge: { hint: '连线两端只能选择已定义节点。', addLabel: '新增连线' },
  };
  const activeSectionMeta = computed(() => {
    const key = activeItem.value.key;
    return key === 'node' || key === 'edge' ? sectionMeta[key] : null;
  });
  const activeStepIndex = computed(() =>
    Math.max(
      workflowSteps.value.findIndex((item) => item.key === activeKey.value),
      0,
    ),
  );
  const completeStepActive = computed(() => visible.value && activeKey.value === 'complete');
  const triggerStepActive = computed(() => visible.value && activeKey.value === 'trigger');
  const stepProgressText = computed(() => {
    if (completeStepActive.value) {
      return '最后一步 · 校验后提交';
    }
    return `步骤 ${activeStepIndex.value + 1} / ${workflowSteps.value.length}`;
  });
  const queryFormConfig = computed(() =>
    activeItem.value.config.queryForm
      ? (normalizeQueryFormConfig(activeItem.value.key, activeItem.value.config.queryForm) as unknown as FormRecord)
      : ({} as FormRecord),
  );
  const tableConfig = computed(() =>
    activeItem.value.config.tableConfig
      ? (normalizeTableConfig(activeItem.value.config.tableConfig) as unknown as TableRecord)
      : ({} as TableRecord),
  );
  const editFormConfig = computed(() =>
    activeItem.value.editConfig
      ? (normalizeEditFormConfig(activeItem.value.key, activeItem.value.editConfig) as unknown as FormRecord)
      : ({} as FormRecord),
  );

  const cloneConfig = <T,>(config: T): T => JSON.parse(JSON.stringify(config));

  const makeLocalDatasource = (data: any[]) => ({
    type: 'local',
    data,
  });

  const makeHttpDatasource = (url: string, parameter: Record<string, unknown>, convert: Record<string, string>) => ({
    multiple: false,
    type: 'http',
    config: {
      url,
      parameter: parameter,
      method: 'post',
    },
    convert: JSON.stringify(convert),
  });

  const injectWorkflowId = (param: Record<string, unknown>) => {
    if (selectedWorkflowId.value) {
      return { ...param, workflowId: selectedWorkflowId.value };
    }
    return param;
  };

  const setField = (config: any, fieldCode: string, patch: Record<string, unknown>) => {
    const field = config.fieldList?.find((item: any) => item.fieldCode === fieldCode);
    if (field) {
      Object.assign(field, patch);
    }
  };

  const removeFields = (config: any, fieldCodes: string[]) => {
    config.fieldList = config.fieldList?.filter((field: any) => !fieldCodes.includes(field.fieldCode)) || [];
  };

  const normalizeQueryFormConfig = (key: ConfigKey, sourceConfig: any) => {
    const config = cloneConfig(sourceConfig);
    removeFields(config, ['workflowId']);
    return config;
  };

  const normalizeTableConfig = (sourceConfig: any) => {
    const config = cloneConfig(sourceConfig);
    removeFields(config, ['workflowId']);
    return config;
  };

  const normalizeEditFormConfig = (key: ConfigKey, sourceConfig: any) => {
    const config = cloneConfig(sourceConfig);
    setField(config, 'workflowId', { hidden: true, required: false });
    if (key === 'node') {
      setField(config, 'sourceModelCode', {
        fieldType: 'select',
        fieldName: '数据模型',
        description: '请选择节点对应的数据模型',
        datasource: makeHttpDatasource('/admin/model/filterList', { status: true }, { key: 'code', label: 'name', value: 'code' }),
      });
    }
    if (key === 'edge') {
      const datasource = makeLocalDatasource(nodeOptions.value);
      setField(config, 'fromNodeKey', {
        fieldType: 'select',
        description: nodeOptions.value.length ? '请选择起始节点' : '请先维护节点定义',
        datasource,
      });
      setField(config, 'toNodeKey', {
        fieldType: 'select',
        description: nodeOptions.value.length ? '请选择目标节点' : '请先维护节点定义',
        datasource,
      });
    }
    return config;
  };

  const fetchData = async () => {
    if (completeStepActive.value || !selectedWorkflowId.value) {
      tableData.value = [];
      pageTotal.value = 0;
      setLoading(false);
      return;
    }
    if (triggerStepActive.value) {
      return;
    }
    setLoading(true);
    try {
      const pageData = await activeItem.value.api.page(pageParam.value, injectWorkflowId(queryParam.value));
      const records = pageData.records || [];
      tableData.value = activeItem.value.key === 'node' ? [...records].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0)) : records;
      pageTotal.value = Number.parseInt(pageData.total, 10);
    } finally {
      setLoading(false);
    }
  };

  const resetListState = () => {
    queryParam.value = {};
    pageParam.value = { current: 1, size: 10 };
    editFormVisible.value = false;
    editParam.value = {};
  };

  const ensureWorkflowOptions = async () => {
    if (activeItem.value.key === 'trigger') {
      return true;
    }
    if (activeItem.value.key === 'edge') {
      await loadNodeOptions();
      if (!nodeOptions.value.length) {
        message.warning('请先在节点定义中创建节点');
        activeKey.value = 'node';
        await fetchData();
        return false;
      }
    }
    return true;
  };

  const addData = async () => {
    if (completeStepActive.value) {
      return;
    }
    if (!selectedWorkflowId.value) {
      message.warning('请先进入工作流配置');
      return;
    }
    if (!(await ensureWorkflowOptions())) {
      return;
    }
    editFormTitle.value = activeItem.value.addTitle;
    editParam.value = injectWorkflowId({ ...activeItem.value.defaults });
    editFormVisible.value = true;
  };

  const editData = async (row: any) => {
    if (completeStepActive.value) {
      return;
    }
    if (!(await ensureWorkflowOptions())) {
      return;
    }
    editFormTitle.value = activeItem.value.editTitle;
    editParam.value = injectWorkflowId({ ...activeItem.value.defaults, ...row });
    editFormVisible.value = true;
  };

  const closeConfigModal = async () => {
    visible.value = false;
    selectedWorkflow.value = undefined;
    nodeOptions.value = [];
    triggerConfigured.value = false;
    edgeCount.value = null;
    validationResult.value = undefined;
    resetListState();
  };

  const deleteData = async (row: any) => {
    if (completeStepActive.value) {
      return;
    }
    const data = await activeItem.value.api.deleteById({ id: row.id });
    if (data) {
      message.success('删除成功');
      if (activeItem.value.key === 'node') {
        await loadNodeOptions();
      }
      if (activeItem.value.key === 'edge') {
        await refreshEdgeCount();
      }
      await fetchData();
    } else {
      message.error({ content: '删除失败', duration: 2 });
    }
  };

  const search = () => {
    if (completeStepActive.value) {
      return;
    }
    pageParam.value = { ...pageParam.value, current: 1 };
    fetchData();
  };

  const refreshAfterEditSubmit = async () => {
    if (activeItem.value.key === 'node') {
      await loadNodeOptions();
    }
    if (activeItem.value.key === 'trigger') {
      triggerFormRef.value?.loadTriggerRecord();
      await loadNodeOptions();
      await refreshTriggerStatus();
      return;
    }
    if (activeItem.value.key === 'edge') {
      await refreshEdgeCount();
    }
    search();
  };

  const closeEditModal = () => {
    editFormVisible.value = false;
    editParam.value = {};
  };

  const handleStepChange = async (step: number) => {
    await goToStep(step);
  };

  const goToStep = async (stepIndex: number) => {
    const nextItem = workflowSteps.value[stepIndex];
    if (!nextItem || nextItem.key === activeKey.value) {
      return;
    }
    if (nextItem.key === 'edge') {
      await loadNodeOptions();
      if (!nodeOptions.value.length) {
        message.warning('请先在节点定义中创建节点');
        activeKey.value = 'node';
        validationResult.value = undefined;
        resetListState();
        await fetchData();
        return;
      }
    }
    activeKey.value = nextItem.key;
    validationResult.value = undefined;
    resetListState();
    if (activeKey.value === 'trigger') {
      await loadNodeOptions();
    }
    await fetchData();
  };

  const completeConfig = async () => {
    if (!selectedWorkflowId.value) {
      message.warning('请先进入工作流配置');
      return;
    }
    validatingConfig.value = true;
    try {
      validationResult.value = normalizeValidationResult(
        await updateWorkflowDefinitionStatus({ id: selectedWorkflowId.value, status: true }),
      );
      if (validationResult.value?.passed) {
        message.success('校验通过并已启用');
        await closeConfigModal();
        emit('refresh');
      } else {
        message.error('校验未通过，请处理后重试');
      }
    } finally {
      validatingConfig.value = false;
    }
  };

  const normalizeValidationResult = (result: any) => {
    const data = result?.result || result?.data || result || {};
    return {
      passed: Boolean(data.passed),
      summary: data.summary,
      errors: Array.isArray(data.errors) ? data.errors : [],
      warnings: Array.isArray(data.warnings) ? data.warnings : [],
    };
  };

  // 校验错误文案关键词 → 目标配置步骤；无法识别或目标步骤不可见的条目返回 null（不显示「去处理」）
  const errorStepTarget = (text: string): WorkflowStepKey | null => {
    let key: WorkflowStepKey | null = null;
    if (/START|触发/.test(text)) {
      key = 'trigger';
    } else if (text.includes('连线')) {
      key = 'edge';
    } else if (text.includes('节点')) {
      key = 'node';
    }
    if (!key || !workflowSteps.value.some((item) => item.key === key)) {
      return null;
    }
    return key;
  };

  const onJumpFromError = (text: string) => {
    const key = errorStepTarget(text);
    if (key) {
      void goToStep(workflowSteps.value.findIndex((item) => item.key === key));
    }
  };

  const loadNodeOptions = async () => {
    if (!selectedWorkflowId.value) {
      nodeOptions.value = [];
      return;
    }
    const nodes = await workflowNodeApi.list({ workflowId: selectedWorkflowId.value, status: true });

    nodeOptions.value = (nodes || []).map((item: any) => ({
      key: item.nodeKey,
      value: item.nodeKey,
      label: `${item.nodeName || item.nodeKey}(${item.nodeKey})`,
      nodeType: item.nodeType,
      sourceModelCode: item.sourceModelCode,
    }));
  };

  const refreshTriggerStatus = async () => {
    if (!selectedWorkflowId.value) {
      triggerConfigured.value = false;
      return;
    }
    try {
      const record = await workflowTriggerApi.getByWorkflowId({ workflowId: selectedWorkflowId.value });
      triggerConfigured.value = Boolean(record && record.id);
    } catch {
      triggerConfigured.value = false;
    }
  };

  const refreshEdgeCount = async () => {
    if (!selectedWorkflowId.value || !orchestrationEnabled.value) {
      edgeCount.value = null;
      return;
    }
    try {
      const edges = await workflowEdgeApi.list({ workflowId: selectedWorkflowId.value });
      edgeCount.value = Array.isArray(edges) ? edges.length : 0;
    } catch {
      edgeCount.value = null;
    }
  };

  const refreshStepStatus = async () => {
    await Promise.all([refreshTriggerStatus(), refreshEdgeCount()]);
  };

  const onTriggerSaved = async () => {
    await loadNodeOptions();
    await refreshTriggerStatus();
    emit('refresh');
  };

  const handleEvent = useEventHandle({
    add: addData,
    edit: editData,
    delete: deleteData,
    search,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    edit: editData,
    delete: deleteData,
    search: fetchData,
  });

  const editModalHandleEvent = useEventHandle({
    success: refreshAfterEditSubmit,
    afterClose: closeEditModal,
  });

  const open = async (workflow: any) => {
    selectedWorkflow.value = workflow;
    activeKey.value = 'trigger';
    visible.value = true;
    resetListState();
    await loadNodeOptions();
    await fetchData();
    await refreshStepStatus();
  };

  defineExpose({ open });
</script>

<style scoped lang="less">
  .workflow-config-steps {
    min-height: 52px;
    margin-bottom: 16px;
    padding: 10px 12px;
    border-radius: var(--sp-border-radius-block);
    background: var(--sp-color-fill-subtle);
  }

  .workflow-config-body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 256px;
    gap: 16px;
    align-items: start;
    min-width: 0;
  }

  .workflow-config-main {
    min-width: 0;
  }

  .workflow-config-constraints {
    position: sticky;
    top: 0;
    padding: 16px;
    border: 1px solid var(--sp-color-border-weak);
    border-radius: var(--sp-border-radius-large);
    background: var(--sp-color-surface-container);
  }

  .workflow-constraints__header {
    padding-bottom: 12px;
    border-bottom: 1px solid var(--sp-color-border-weak);
  }

  .workflow-constraints__title {
    color: var(--sp-color-text-primary);
    font-size: 14px;
    font-weight: 600;
    line-height: 22px;
  }

  .workflow-constraints__hint {
    margin-top: 2px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .workflow-constraints__list {
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin: 0;
    padding: 14px 0;
    list-style: none;
  }

  .workflow-constraints__list li {
    display: flex;
    gap: 10px;
    min-width: 0;
  }

  .workflow-constraints__index {
    flex: 0 0 auto;
    color: var(--sp-color-text-brand);
    font-size: 11px;
    font-weight: 600;
    line-height: 20px;
  }

  .workflow-constraints__list strong {
    display: block;
    color: var(--sp-color-text-primary);
    font-size: 12px;
    font-weight: 600;
    line-height: 20px;
  }

  .workflow-constraints__list p {
    margin: 2px 0 0;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .workflow-constraints__state {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-top: 12px;
    border-top: 1px solid var(--sp-color-border-weak);
    color: var(--sp-color-text-secondary);
    font-size: 12px;
  }

  .workflow-config-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
  }

  .workflow-section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;
  }

  .workflow-section-header__info {
    min-width: 0;
  }

  .workflow-section-header__title {
    color: var(--sp-color-text-primary);
    font-size: 14px;
    font-weight: 600;
    line-height: 22px;
  }

  .workflow-section-header__hint {
    margin-top: 2px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .workflow-config-progress {
    color: var(--sp-color-text-secondary);
    font-size: 12px;
    line-height: 20px;
  }

  .workflow-validation-result {
    width: 720px;
    max-width: 100%;
    margin: 0 auto;
  }

  .workflow-validation-list {
    margin: 0;
    padding-left: 18px;
    text-align: left;
  }

  .workflow-validation-list li {
    display: flex;
    align-items: flex-start;
    gap: 8px;
  }

  .workflow-validation-list__text {
    flex: 1;
    min-width: 0;
  }

  @media (max-width: 1080px) {
    .workflow-config-body {
      grid-template-columns: minmax(0, 1fr);
    }

    .workflow-config-constraints {
      position: static;
    }
  }
</style>
