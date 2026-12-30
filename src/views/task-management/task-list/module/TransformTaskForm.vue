<template>
  <div class="transform-task-form">
    <!-- 步骤头：SpASteps 原生面板步骤条（type=panel size=small），完成/当前/未开始三态原生观感，点击步骤回看走 setCurrent 链路 -->
    <SpASteps class="task-edit-steps" type="panel" size="small" :current="current" :items="stepItems" @change="setCurrent" />
    <SpAForm
      ref="formRef"
      class="task-edit-form"
      :model="formModel"
      :label-col-props="{ span: 6 }"
      :wrapper-col-props="{ span: 18 }"
      label-align="end"
    >
      <!-- 内容区 section head：左侧步骤名与步数文案，右侧「查看核心流程」文字按钮 -->
      <div class="task-edit-section-head">
        <div class="task-edit-section-info">
          <span class="task-edit-section-title">{{ stepItems[current]?.title }}</span>
          <span class="task-edit-section-meta">第 {{ current + 1 }} 步，共 {{ stepItems.length }} 步</span>
        </div>
        <SpATooltip title="任务转换、字段映射，点击【核心流程】按钮" placement="left">
          <SpAButton color="primary" variant="text" @click="handleShowProcessImage">查看核心流程</SpAButton>
        </SpATooltip>
      </div>
      <SpARow v-if="current === 0" :gutter="16">
        <SpACol :span="12">
          <SpAFormItem name="sourceAppId" label="源应用" required>
            <SpSelectDS v-model="formModel.sourceAppId" :datasource="sourceApplicationDataSource" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="targetAppId" label="目标应用" required>
            <SpSelectDS v-model="formModel.targetAppId" :datasource="targetApplicationDataSource" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="sourceModelCode" label="源数据模型" required>
            <SpSelectDS
              :key="`source-api-${formModel.sourceAppId || 'empty'}`"
              v-model="formModel.sourceModelCode"
              :datasource="sourceApiDataSource"
            />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="targetModelCode" label="目标数据模型" required>
            <SpSelectDS
              :key="`target-api-${formModel.targetAppId || 'empty'}`"
              v-model="formModel.targetModelCode"
              :datasource="targetApiDataSource"
            />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="taskName" label="任务名称" required>
            <SpAInput v-model:value="formModel.taskName" placeholder="请输入任务名称" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="targetParamRuleTemplateCode" label="目标入参规则" required>
            <SpSelectDS v-model="formModel.targetParamRuleTemplateCode" :datasource="targetParamRuleDataSource" />
            <div class="target-param-rule-hint">{{ targetParamRuleHint }}</div>
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="requestShouldReEncrypt" label="目标请求是否加密" required>
            <SpSelectDS v-model="formModel.requestShouldReEncrypt" :datasource="encryptStatusDataSource" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="responseShouldReEncrypt" label="响应数据是否加密" required>
            <SpSelectDS v-model="formModel.responseShouldReEncrypt" :datasource="encryptStatusDataSource" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="requestTransform" label="请求映射" required>
            <SpASwitch v-model:value="formModel.requestTransform" :default-checked="true" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="responseTransform" label="响应映射" required>
            <SpASwitch v-model:value="formModel.responseTransform" :default-checked="true" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="maxRetries" label="最大重试次数" required>
            <SpNumber v-model="formModel.maxRetries" placeholder="请输入最大重试次数" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="status" label="状态" required>
            <SpASwitch v-model:value="formModel.status" :default-checked="true" />
          </SpAFormItem>
        </SpACol>
      </SpARow>
      <FieldMappingConfig
        v-if="current === 1"
        mapping-type="request"
        :source-app-id="formModel.sourceAppId"
        :target-app-id="formModel.targetAppId"
        :source-model-code="formModel.sourceModelCode"
        :target-model-code="formModel.targetModelCode"
        :table-config="requestTableConfig"
        :form-model="formModel"
        @add-mapping="addRequestData"
        @delete-mapping="deleteRequestData"
      />
      <FieldMappingConfig
        v-if="current === 2"
        mapping-type="response"
        :source-app-id="formModel.sourceAppId"
        :target-app-id="formModel.targetAppId"
        :source-model-code="formModel.sourceModelCode"
        :target-model-code="formModel.targetModelCode"
        :table-config="responseTableConfig"
        :form-model="formModel"
        @add-mapping="addResponseData"
        @delete-mapping="deleteResponseData"
      />
    </SpAForm>
    <!-- 核心流程交互图：应用内全宽抽屉承载独立 Archify 文档页，头部保留新窗口入口 -->
    <SpADrawer v-model:open="processDrawerVisible" size="100%" destroy-on-hidden :footer="null">
      <template #title>
        <div class="process-doc-drawer-title">
          <span>任务核心转换、映射流程</span>
          <SpATooltip title="在新窗口独立查看（支持深浅色主题与动画）" placement="left">
            <SpAButton size="small" variant="outline" @click="openProcessDocInNewWindow">新窗口打开</SpAButton>
          </SpATooltip>
        </div>
      </template>
      <iframe v-if="processDrawerVisible" class="process-doc-frame" :src="processDocUrl" title="任务核心转换、映射流程" />
    </SpADrawer>
  </div>
</template>

<script lang="ts" setup>
  import { computed, nextTick } from 'vue';
  import useSchemaRuleTemplates from '@/hooks/useSchemaRuleTemplates';
  import { message } from 'antdv-next';
  import { getById } from '@/api/task';
  import { filterList as filterApiList } from '@/api/api';
  import { applicationList } from '@/api/application';
  import { listDictOptionsByKeys } from '@/api/dict';
  import jsonConfig from '@/pageconfig/field-mapping.json';
  import { dataSourceManager } from '@sparkzxl/ui-components'; // 引入数据源管理器
  import FieldMappingConfig from './FieldMappingConfig.vue';
  import { buildTaskSubmitData, FieldMappingRow, normalizeFieldMapping, validateTaskFieldMappingsForSubmit } from './fieldMappingUtils';

  // 核心流程交互图：静态资源目录下的 Archify 独立文档页（dev 与生产均为 /docs/ 固定路径）
  const processDrawerVisible = ref(false);
  const processDocUrl = '/docs/transform-task-mapping.html';

  const emit = defineEmits(['update:current']);

  // 向导三步定义：步骤头、内容区 section head 与底部进度文案共用
  const stepItems = [
    { key: 'task-config', title: '任务配置', content: '填写任务配置信息' },
    { key: 'request-mapping', title: '请求映射', content: '对请求参数进行映射' },
    { key: 'response-mapping', title: '响应映射', content: '对响应参数进行映射' },
  ];

  function toEncryptFlag(value: unknown): '1' | '0' {
    return value === true || value === 1 || value === '1' || value === 'true' ? '1' : '0';
  }

  const generateFormModel = () => {
    return {
      id: null,
      taskId: null,
      taskName: null,
      sourceAppId: null,
      targetAppId: null,
      sourceModelCode: null,
      targetModelCode: null,
      targetParamRuleTemplateCode: null,
      requestTransform: false,
      requestFieldMappingList: [],
      requestShouldReEncrypt: '1',
      responseShouldReEncrypt: '0',
      responseTransform: false,
      responseFieldMappingList: [],
      status: true,
      maxRetries: 5,
    };
  };

  defineProps({
    current: {
      type: Number,
      required: true,
      default: () => 0,
    },
    data: {
      type: Object,
      required: false,
      default: () => {
        return {};
      },
    },
  });
  const { requestTableConfig } = jsonConfig;
  const { responseTableConfig } = jsonConfig;
  const formRef = ref();
  const formModel = ref<any>(generateFormModel());
  interface ApiOption {
    key: number | string;
    id: number | string;
    apiName: string;
    modelCode: string;
    label: string;
    value: string;
  }

  const sourceApiOptions = ref<ApiOption[]>([]);
  const targetApiOptions = ref<ApiOption[]>([]);
  const isInitializing = ref(false);

  const setCurrent = (data: number) => {
    emit('update:current', Math.min(2, Math.max(0, data)));
  };

  const handleShowProcessImage = () => {
    processDrawerVisible.value = true;
  };
  const openProcessDocInNewWindow = () => {
    window.open(processDocUrl, '_blank', 'noopener');
  };
  const addRequestData = async (data: FieldMappingRow) => {
    formModel.value.requestFieldMappingList = upsertFieldMapping(formModel.value.requestFieldMappingList, data);
  };

  const deleteRequestData = async (row: FieldMappingRow) => {
    const { requestFieldMappingList } = formModel.value;
    formModel.value.requestFieldMappingList = deleteFieldMapping(requestFieldMappingList, row);
  };
  const addResponseData = async (data: FieldMappingRow) => {
    formModel.value.responseFieldMappingList = upsertFieldMapping(formModel.value.responseFieldMappingList, data);
  };

  const deleteResponseData = async (row: FieldMappingRow) => {
    const { responseFieldMappingList } = formModel.value;
    formModel.value.responseFieldMappingList = deleteFieldMapping(responseFieldMappingList, row);
  };

  function upsertFieldMapping(list: FieldMappingRow[] = [], row: FieldMappingRow) {
    const normalized = normalizeFieldMapping(row, [], []);
    const index = list.findIndex((item) => {
      if (normalized.localId && item.localId) {
        return item.localId === normalized.localId;
      }
      return normalized.id && item.id === normalized.id;
    });

    if (index >= 0) {
      const nextList = [...list];
      nextList[index] = {
        ...nextList[index],
        ...normalized,
      };
      return nextList;
    }

    return [...list, normalized];
  }

  function deleteFieldMapping(list: FieldMappingRow[] = [], row: FieldMappingRow) {
    return list.filter((item) => {
      if (row.localId) {
        return item.localId !== row.localId;
      }
      if (row.id) {
        return item.id !== row.id;
      }
      return !(item.sourceFieldId === row.sourceFieldId && item.targetFieldId === row.targetFieldId);
    });
  }

  function normalizeFieldMappingList(list: FieldMappingRow[] = []) {
    return (list || []).map((item) => normalizeFieldMapping(item, [], []));
  }

  function buildSubmitData() {
    return buildTaskSubmitData(formModel.value);
  }

  const applicationOptions = ref<any[]>([]);
  const sourceApplicationDataSource = ref();
  const targetApplicationDataSource = ref();
  const sourceApiDataSource = ref();
  const targetApiDataSource = ref();
  // 任务侧只按种类与启用状态筛选模板，模板为全局配置
  const templateScope = computed(() => ({ role: '', rpcType: '' }));
  const { datasource: targetParamRuleDataSource } = useSchemaRuleTemplates(
    'TARGET_PARAM_RULE',
    () => templateScope.value,
    () => formModel.value.targetParamRuleTemplateCode,
  );
  const targetResource = computed(() => {
    if (!formModel.value.targetAppId || !formModel.value.targetModelCode) {
      return null;
    }
    return targetApiOptions.value.find((item) => item.modelCode === formModel.value.targetModelCode) || null;
  });
  const targetParamRuleHint = computed(() =>
    targetResource.value
      ? '目标资源的请求结构解析会按其模板包装映射结果，再放入本规则的「映射后的业务数据」字段。'
      : '先选择目标资源',
  );
  const encryptStatusDataSource = ref();
  const dictTypes = [{ key: 'encryptStatus', dataType: 'shouldReEncrypt' }];

  const syncTaskNameFromModel = (modelCode: unknown) => {
    if (isInitializing.value) {
      return;
    }
    const code = modelCode == null ? '' : String(modelCode);
    const selectedApi = sourceApiOptions.value.find((item) => item.modelCode === code);
    if (selectedApi?.apiName) {
      formModel.value.taskName = selectedApi.apiName;
    }
  };

  function normalizeApiOptions(apiList: any[]) {
    return (apiList || []).map((item: any) => ({
      ...item,
      key: item.id,
      id: item.id,
      apiName: item.apiName || item.modelCode,
      modelCode: item.modelCode,
      label: item.apiName || item.modelCode,
      value: item.modelCode,
    }));
  }

  function normalizeApplicationOptions(applicationListData: any[]) {
    return (applicationListData || []).map((item: any) => ({
      ...item,
      key: item.appId,
      label: item.appName,
      value: item.appId,
    }));
  }

  function normalizeAppId(appId: unknown) {
    return appId == null || appId === '' ? '' : String(appId);
  }

  function isSameApplicationSelected() {
    const sourceAppId = normalizeAppId(formModel.value.sourceAppId);
    const targetAppId = normalizeAppId(formModel.value.targetAppId);
    return !!sourceAppId && !!targetAppId && sourceAppId === targetAppId;
  }

  function createApplicationDataSource(excludedAppId: unknown, currentAppId: unknown) {
    const excludedValue = normalizeAppId(excludedAppId);
    const currentValue = normalizeAppId(currentAppId);
    const options = excludedValue
      ? applicationOptions.value.filter((item) => {
          const value = normalizeAppId(item.value);
          return value !== excludedValue || value === currentValue;
        })
      : applicationOptions.value;
    return dataSourceManager.createStaticSource(options);
  }

  function refreshApplicationSelectDataSources() {
    sourceApplicationDataSource.value = createApplicationDataSource(formModel.value.targetAppId, formModel.value.sourceAppId);
    targetApplicationDataSource.value = createApplicationDataSource(formModel.value.sourceAppId, formModel.value.targetAppId);
  }

  async function refreshApplicationDataSource() {
    const applications = await applicationList({ status: true });
    applicationOptions.value = normalizeApplicationOptions(applications || []);
    refreshApplicationSelectDataSources();
  }

  async function refreshDictDataSources() {
    const dictOptionMap = await listDictOptionsByKeys(dictTypes);
    encryptStatusDataSource.value = dataSourceManager.createStaticSource(dictOptionMap.encryptStatus || []);
  }

  async function loadApiOptions(appId: string | null, apiRole: 'SOURCE' | 'TARGET') {
    if (!appId) {
      return [];
    }
    const apis = await filterApiList({ appId, apiRole, status: true });
    return normalizeApiOptions(apis || []);
  }

  async function refreshApiDataSource(appId: string | null, apiRole: 'SOURCE' | 'TARGET') {
    const options = await loadApiOptions(appId, apiRole);
    if (apiRole === 'SOURCE') {
      sourceApiOptions.value = options;
      sourceApiDataSource.value = dataSourceManager.createStaticSource(options);
      return;
    }
    targetApiOptions.value = options;
    targetApiDataSource.value = dataSourceManager.createStaticSource(options);
  }

  async function refreshSourceApiDataSource(appId: string | null) {
    await refreshApiDataSource(appId, 'SOURCE');
  }

  async function refreshTargetApiDataSource(appId: string | null) {
    await refreshApiDataSource(appId, 'TARGET');
  }

  const initFormModel = async (data: any) => {
    isInitializing.value = true;
    try {
      await Promise.all([refreshApplicationDataSource(), refreshDictDataSources()]);

      if (data.id !== undefined && data.id !== null) {
        const result = await getById({ id: data.id });
        formModel.value.id = result.id;
        formModel.value.taskId = result.taskId;
        formModel.value.taskName = result.taskName;
        formModel.value.sourceAppId = result.sourceAppId;
        formModel.value.targetAppId = result.targetAppId;
        refreshApplicationSelectDataSources();
        await Promise.all([
          refreshSourceApiDataSource(formModel.value.sourceAppId),
          refreshTargetApiDataSource(formModel.value.targetAppId),
        ]);
        formModel.value.sourceModelCode = result.sourceModelCode;
        formModel.value.targetModelCode = result.targetModelCode;
        formModel.value.targetParamRuleTemplateCode = result.targetParamRuleTemplateCode;
        formModel.value.requestTransform = result.requestTransform;
        formModel.value.requestFieldMappingList = normalizeFieldMappingList(result.requestFieldMappingList);
        formModel.value.requestShouldReEncrypt = toEncryptFlag(result.requestShouldReEncrypt);
        formModel.value.responseShouldReEncrypt = toEncryptFlag(result.responseShouldReEncrypt);
        formModel.value.responseTransform = result.responseTransform;
        formModel.value.responseFieldMappingList = normalizeFieldMappingList(result.responseFieldMappingList);
        formModel.value.status = result.status;
        formModel.value.maxRetries = result.maxRetries;
      } else {
        await Promise.all([
          refreshSourceApiDataSource(formModel.value.sourceAppId),
          refreshTargetApiDataSource(formModel.value.targetAppId),
        ]);
      }
    } finally {
      await nextTick();
      isInitializing.value = false;
    }
  };
  const resetForm = () => {
    formRef.value?.resetFields();
    formRef.value?.clearValidate();
    formModel.value = generateFormModel();
    applicationOptions.value = [];
    sourceApplicationDataSource.value = undefined;
    targetApplicationDataSource.value = undefined;
    sourceApiDataSource.value = undefined;
    targetApiDataSource.value = undefined;
    encryptStatusDataSource.value = undefined;
    sourceApiOptions.value = [];
    targetApiOptions.value = [];
    isInitializing.value = false;
  };

  // 尽量定位首个校验失败字段：优先表单实例 scrollToField，回退到错误样式节点滚动，并聚焦可输入控件
  const focusFirstInvalidField = async (error: unknown) => {
    await nextTick();
    const errorFields = (error as { errorFields?: { name?: (string | number)[] }[] })?.errorFields;
    const firstName = errorFields?.[0]?.name;
    const formEl = formRef.value?.$el as HTMLElement | undefined;
    if (Array.isArray(firstName) && firstName.length > 0) {
      formRef.value?.scrollToField?.(firstName);
    } else {
      formEl?.querySelector<HTMLElement>('[class*="-has-error"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    const firstErrorItem = formEl?.querySelector<HTMLElement>('[class*="-has-error"]');
    firstErrorItem?.querySelector<HTMLElement>('input, textarea, select')?.focus({ preventScroll: true });
  };
  const validateForSubmit = async () => {
    try {
      await formRef.value?.validate();
    } catch (error) {
      // 字段校验失败：定位回步骤 0，并尽量滚动/聚焦首个失败字段（失败字段数据保留在 formModel，可回看修正）
      setCurrent(0);
      await focusFirstInvalidField(error);
      throw error instanceof Error ? error : new Error('表单校验未通过');
    }
    if (isSameApplicationSelected()) {
      setCurrent(0);
      message.warning('源应用和目标应用不能相同');
      throw new Error('源应用和目标应用不能相同');
    }
    const validateResult = validateTaskFieldMappingsForSubmit(formModel.value);
    if (!validateResult.valid) {
      // 映射校验失败：按 failedStep 定位到对应映射步骤（1=请求映射，2=响应映射）
      setCurrent(validateResult.failedStep ?? 1);
      message.warning(validateResult.message || '请完整配置字段映射');
      throw new Error(validateResult.message || '请完整配置字段映射');
    }
  };

  watch(
    () => formModel.value.sourceModelCode,
    (modelCode) => {
      syncTaskNameFromModel(modelCode);
    },
  );

  watch(
    () => formModel.value.sourceAppId,
    async (appId) => {
      if (isInitializing.value) {
        return;
      }
      if (normalizeAppId(appId) && normalizeAppId(appId) === normalizeAppId(formModel.value.targetAppId)) {
        message.warning('源应用和目标应用不能相同');
        formModel.value.sourceAppId = null;
        refreshApplicationSelectDataSources();
        await refreshSourceApiDataSource(null);
        formModel.value.sourceModelCode = null;
        formModel.value.requestFieldMappingList = [];
        formModel.value.responseFieldMappingList = [];
        return;
      }
      refreshApplicationSelectDataSources();
      await refreshSourceApiDataSource(appId);
      formModel.value.sourceModelCode = null;
      formModel.value.requestFieldMappingList = [];
      formModel.value.responseFieldMappingList = [];
    },
  );

  watch(
    () => formModel.value.targetAppId,
    async (appId) => {
      if (isInitializing.value) {
        return;
      }
      if (normalizeAppId(appId) && normalizeAppId(appId) === normalizeAppId(formModel.value.sourceAppId)) {
        message.warning('源应用和目标应用不能相同');
        formModel.value.targetAppId = null;
        refreshApplicationSelectDataSources();
        await refreshTargetApiDataSource(null);
        formModel.value.targetModelCode = null;
        formModel.value.requestFieldMappingList = [];
        formModel.value.responseFieldMappingList = [];
        return;
      }
      refreshApplicationSelectDataSources();
      await refreshTargetApiDataSource(appId);
      formModel.value.targetModelCode = null;
      formModel.value.requestFieldMappingList = [];
      formModel.value.responseFieldMappingList = [];
    },
  );

  watch(
    () => [formModel.value.sourceModelCode, formModel.value.targetModelCode],
    () => {
      if (!isInitializing.value) {
        formModel.value.requestFieldMappingList = [];
        formModel.value.responseFieldMappingList = [];
      }
    },
  );

  defineExpose({
    stepItems,
    getSubmitData: buildSubmitData,
    initFormModel,
    resetForm,
    setCurrent,
    validateForSubmit,
  });
</script>

<style lang="less" scoped>
  .target-param-rule-hint {
    margin-top: 4px;
    font-size: 12px;
    line-height: 18px;
    color: var(--color-text-3);
  }

  .transform-task-form {
    display: flex;
    flex-direction: column;
    max-height: calc(85vh - 110px);
    color: var(--sp-color-text-primary);
  }

  // 步骤头：SpASteps 原生面板步骤条（三态原生观感），在根 flex 列布局中固定不伸缩
  .task-edit-steps {
    flex: 0 0 auto;
    min-width: 0;
  }

  // 内容区 section head：左侧步骤名与步数文案，右侧「查看核心流程」文字按钮
  .task-edit-section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 0 12px;
  }

  .task-edit-section-info {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
  }

  .task-edit-section-title {
    color: var(--sp-color-text-primary);
    font-size: var(--sp-font-size-body-3);
    font-weight: var(--sp-font-weight-600);
  }

  .task-edit-section-meta {
    color: var(--sp-color-text-secondary);
    font-size: var(--sp-font-size-caption);
  }

  .task-edit-form {
    flex: 1 1 auto;
    min-height: 0;
    overflow-x: hidden;
    overflow-y: auto;
  }

  // 核心流程抽屉标题行：标题与「新窗口打开」按钮两端对齐
  .process-doc-drawer-title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  // 流程文档 iframe：填满抽屉内容区
  .process-doc-frame {
    width: 100%;
    height: calc(100vh - 120px);
    border: none;
    border-radius: 8px;
  }
</style>
