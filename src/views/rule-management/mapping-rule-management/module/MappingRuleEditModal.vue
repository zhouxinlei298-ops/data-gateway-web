<template>
  <SpAModal
    :open="open"
    :width="modalStyle.width"
    :styles="{ body: modalBodyStyle }"
    title-align="start"
    :title="title"
    destroy-on-hidden
    @cancel="handleClose"
  >
    <div class="rule-builder-layout">
      <!-- 步骤头：SpASteps 原生面板步骤条（type=panel size=small），三步定义见 stepItems，点击步骤回看走 setCurrent 链路 -->
      <SpASteps class="rule-builder-steps" type="panel" size="small" :current="currentStep" :items="stepItems" @change="setCurrent" />
      <!-- 内容区 section head：左侧步骤名与步数文案 -->
      <div class="rule-builder-section-head">
        <div class="rule-builder-section-info">
          <span class="rule-builder-section-title">{{ stepItems[currentStep]?.title }}</span>
          <span class="rule-builder-section-meta">第 {{ currentStep + 1 }} 步，共 {{ stepItems.length }} 步</span>
        </div>
      </div>
      <!-- 第 1 步：基本信息（规则编码/名称/类型/规则模板/状态，现有字段不增不减仅重排） -->
      <SpAForm v-if="currentStep === 0" :model="formModel" layout="vertical">
        <SpARow :gutter="16">
          <SpACol :span="12">
            <SpAFormItem name="ruleCode" label="规则编码" required>
              <SpAInput v-model:value="formModel.ruleCode" placeholder="请输入规则编码" @blur="handleRuleCodeBlur" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="ruleName" label="规则名称" required>
              <SpAInput v-model:value="formModel.ruleName" placeholder="请输入规则名称" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="ruleType" label="规则类型" required>
              <SpASelect
                v-model:value="formModel.ruleType"
                placeholder="请选择规则类型"
                :options="ruleTypeOptions"
                @change="handleRuleTypeChange"
              />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="templateCode" label="规则模板">
              <SpASelect
                v-model:value="selectedTemplateCode"
                allow-clear
                :loading="templateLoading"
                placeholder="请选择规则模板"
                :options="ruleTemplateOptions"
                @change="handleTemplateChange"
              />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="status" label="状态" required>
              <SpASwitch v-model:value="formModel.status" />
            </SpAFormItem>
          </SpACol>
        </SpARow>
      </SpAForm>
      <!-- 第 2 步：规则配置 JSON（只读展示）+ 模板参数 -->
      <div v-else-if="currentStep === 1" class="rule-builder-step">
        <div class="rule-builder-block">
          <header class="rule-builder-block__header">
            <div class="rule-builder-block__meta">
              <span class="rule-builder-block__title">规则配置 JSON</span>
              <span class="rule-builder-block__hint">由模板生成，不支持手工编辑；模板中的 ${参数名} 会用于生成可配置参数</span>
            </div>
            <SpAButton size="small" color="default" variant="text" @click="insertRuleConfigTemplate">插入模板</SpAButton>
          </header>
          <pre v-if="formModel.ruleConfig" class="rule-builder-code">{{ formattedRuleConfig }}</pre>
          <p v-else class="rule-builder-block__empty">选择规则模板后自动生成，或点击「插入模板」生成</p>
        </div>
        <div class="rule-builder-block">
          <header class="rule-builder-block__header">
            <div class="rule-builder-block__meta">
              <span class="rule-builder-block__title">模板参数</span>
              <span class="rule-builder-block__hint">由规则编码或规则配置里的 ${参数名} 生成，可调整类型、标签、必填、提示和下拉选项</span>
            </div>
            <div class="rule-builder-block__actions">
              <span class="rule-builder-block__count">{{ templateParamsList.length }} 个参数</span>
              <SpAButton size="small" color="default" variant="text" @click="insertTemplateParams">插入/推断参数模板</SpAButton>
            </div>
          </header>
          <TemplateParamsEditor v-model="templateParamsList" />
        </div>
      </div>
      <!-- 第 3 步：预览确认（原 TemplateParamsPreviewModal 弹窗内容迁移为步骤主内容，弹窗型预览移除） -->
      <div v-else class="rule-builder-preview">
        <header class="rule-builder-block__header">
          <div class="rule-builder-block__meta">
            <span class="rule-builder-block__title">表单模板预览</span>
            <span class="rule-builder-block__hint">模板参数变更后实时刷新</span>
          </div>
          <SpATag class="rule-builder-live-badge">实时</SpATag>
        </header>
        <div class="rule-builder-preview__body">
          <TemplateParamsPreviewForm :params="templateParamsList" />
        </div>
        <div class="rule-builder-preview__note">预览只验证参数和表单结构，不执行真实数据转换。</div>
      </div>
    </div>
    <!-- 底部一行（对齐任务向导 modal footer 配方）：左侧步骤进度，右侧「关闭 | 上一步 | 下一步/提交」 -->
    <template #footer>
      <div class="rule-builder-footer">
        <span class="rule-builder-footer__meta">步骤 {{ currentStep + 1 }} / {{ stepItems.length }}</span>
        <SpASpace size="small">
          <SpAButton @click="handleClose">关闭</SpAButton>
          <SpAButton :disabled="currentStep <= 0" @click="goPrev">上一步</SpAButton>
          <SpAButton v-if="currentStep < stepItems.length - 1" color="primary" variant="solid" @click="goNext">下一步</SpAButton>
          <SpAButton v-else color="primary" variant="solid" :disabled="!skeletonReady" @click="handleOk">提交</SpAButton>
        </SpASpace>
      </div>
    </template>
  </SpAModal>
</template>

<script setup lang="ts">
  import { message } from 'antdv-next';
  import { computed, reactive, ref, watch } from 'vue';
  import type { CSSProperties } from 'vue';
  import { MappingRulePayload } from '@/api/mapping-rule';
  import { list as listRuleTemplates, listSkeletons, MappingRuleTemplateVO } from '@/api/mapping-rule-template';
  import {
    formatJson,
    getActiveRuleTypeOptions,
    getDefaultRuleType,
    inferTemplateParamsFromRuleConfig,
    MappingRuleTemplate,
    parseTemplateParams,
    RuleTypeOption,
    setRuleSkeletonConfigs,
    TemplateParam,
    validateRulePayload,
  } from '../utils';
  import TemplateParamsEditor from './TemplateParamsEditor.vue';
  import TemplateParamsPreviewForm from './TemplateParamsPreviewForm.vue';

  const props = defineProps<{
    open: boolean;
    title: string;
    data?: Partial<MappingRulePayload>;
  }>();

  const emit = defineEmits<{
    (event: 'update:open', value: boolean): void;
    (event: 'save', value: MappingRulePayload): void;
  }>();

  const formModel = reactive<MappingRulePayload>({
    ruleCode: '',
    ruleName: '',
    ruleType: getDefaultRuleType(),
    ruleConfig: '',
    templateParams: '',
    status: true,
  });

  const templateParamsList = ref<TemplateParam[]>([]);
  const selectedTemplateCode = ref<string>();
  const templateLoading = ref(false);
  const skeletonLoaded = ref(false);
  const skeletonLoadError = ref(false);
  const ruleTypeOptions = ref<RuleTypeOption[]>(getActiveRuleTypeOptions());
  const remoteRuleTemplates = ref<MappingRuleTemplate[]>([]);
  const currentRuleTemplates = computed(() => remoteRuleTemplates.value);
  const ruleTemplateOptions = computed(() =>
    currentRuleTemplates.value.map((item) => ({ label: item.templateName, value: item.templateCode })),
  );
  const skeletonReady = computed(() => !skeletonLoadError.value && ruleTypeOptions.value.length > 0);

  const modalStyle = {
    // 三步向导对齐规则模板弹窗档位：宽度 min(1000px, 92vw)，给步骤条与两列字段栅格留足空间
    width: 'min(1000px, 92vw)',
  };
  const modalBodyStyle: CSSProperties = {
    height: 'min(640px, calc(100vh - 220px))',
    maxHeight: 'calc(80vh - 120px)',
    overflow: 'auto',
  };
  // 向导三步定义：步骤头、内容区 section head 与底部进度文案共用
  const stepItems = [
    { key: 'base-info', title: '基本信息', content: '填写规则基础信息并选定规则模板' },
    { key: 'rule-config', title: '规则配置与参数', content: '查看规则配置 JSON，维护模板参数' },
    { key: 'preview-confirm', title: '预览确认', content: '预览模板参数表单渲染效果' },
  ];
  const currentStep = ref(0);

  // 步骤导航：上一步/下一步钳位换步；点击步骤条回看走 setCurrent（对齐任务向导链路），校验统一在提交时做
  function setCurrent(step: number) {
    currentStep.value = Math.min(stepItems.length - 1, Math.max(0, step));
  }

  function goPrev() {
    setCurrent(currentStep.value - 1);
  }

  function goNext() {
    setCurrent(currentStep.value + 1);
  }

  function handleClose() {
    emit('update:open', false);
  }

  // 只读展示：与编辑器 json 模式同款的两空格格式化，解析失败时按原字符串呈现。
  const formattedRuleConfig = computed(() => {
    try {
      return JSON.stringify(JSON.parse(formModel.ruleConfig), null, 2);
    } catch {
      return formModel.ruleConfig;
    }
  });

  function cloneTemplateParams(template: MappingRuleTemplate) {
    return template.templateParams.map((item) => ({ ...item, options: item.options ? [...item.options] : [] }));
  }

  async function ensureSkeletonsLoaded() {
    if (skeletonLoaded.value) {
      return;
    }
    try {
      const skeletons = await listSkeletons();
      setRuleSkeletonConfigs(skeletons);
      skeletonLoadError.value = getActiveRuleTypeOptions().length === 0;
      if (skeletonLoadError.value) {
        message.error('规则骨架为空，无法新建或编辑映射规则');
      }
    } catch {
      setRuleSkeletonConfigs([]);
      skeletonLoadError.value = true;
      message.error('规则骨架加载失败，无法新建或编辑映射规则');
    } finally {
      ruleTypeOptions.value = getActiveRuleTypeOptions();
      skeletonLoaded.value = true;
    }
  }

  function parseRemoteTemplate(template: MappingRuleTemplateVO): MappingRuleTemplate {
    return {
      id: template.id,
      templateCode: template.templateCode,
      templateName: template.templateName,
      ruleType: template.ruleType,
      ruleConfig: template.ruleConfig,
      templateParams: parseTemplateParams(template.templateParams),
    };
  }

  async function loadRuleTemplates(ruleType = formModel.ruleType) {
    templateLoading.value = true;
    try {
      const templates = await listRuleTemplates({ ruleType, status: true });
      remoteRuleTemplates.value = templates.map(parseRemoteTemplate);
      syncSelectedTemplate();
    } catch {
      remoteRuleTemplates.value = [];
      syncSelectedTemplate();
      message.error('规则模板加载失败，请稍后重试');
    } finally {
      templateLoading.value = false;
    }
  }

  function findTemplateByCode(templateCode?: string) {
    return currentRuleTemplates.value.find((item) => item.templateCode === templateCode);
  }

  function isSameId(left?: number | string, right?: number | string) {
    return left !== undefined && right !== undefined && String(left) === String(right);
  }

  function syncSelectedTemplate() {
    if (formModel.sourceTemplateId) {
      selectedTemplateCode.value = currentRuleTemplates.value.find((item) => isSameId(item.id, formModel.sourceTemplateId))?.templateCode;
      if (selectedTemplateCode.value) {
        return;
      }
    }
    selectedTemplateCode.value = findTemplateByCode(formModel.ruleCode)?.templateCode;
  }

  function applyRuleTemplate(template: MappingRuleTemplate) {
    selectedTemplateCode.value = template.templateCode;
    formModel.sourceTemplateId = template.id;
    if (!formModel.ruleName) {
      formModel.ruleName = template.templateName;
    }
    formModel.ruleType = template.ruleType;
    formModel.ruleConfig = template.ruleConfig;
    templateParamsList.value = cloneTemplateParams(template);
  }

  function resetForm() {
    const defaultRuleType = getDefaultRuleType();
    Object.assign(formModel, {
      id: props.data?.id,
      ruleCode: props.data?.ruleCode || '',
      ruleName: props.data?.ruleName || '',
      ruleType: ruleTypeOptions.value.some((item) => item.value === props.data?.ruleType) ? props.data?.ruleType : defaultRuleType,
      sourceTemplateId: props.data?.sourceTemplateId,
      ruleConfig: props.data?.ruleConfig || '',
      templateParams: props.data?.templateParams || '',
      status: props.data?.status ?? true,
    });

    try {
      templateParamsList.value = parseTemplateParams(formModel.templateParams);
    } catch {
      templateParamsList.value = [];
    }
    syncSelectedTemplate();
  }

  function handleRuleTypeChange() {
    if (!ruleTypeOptions.value.some((item) => item.value === formModel.ruleType)) {
      formModel.ruleType = getDefaultRuleType();
    }
    selectedTemplateCode.value = undefined;
    formModel.sourceTemplateId = undefined;
    remoteRuleTemplates.value = [];
    formModel.ruleCode = '';
    formModel.ruleName = '';
    formModel.ruleConfig = '';
    templateParamsList.value = [];
    loadRuleTemplates();
  }

  function handleTemplateChange(value: unknown) {
    const templateCode = String(value || '');
    if (!templateCode) {
      formModel.sourceTemplateId = undefined;
      selectedTemplateCode.value = undefined;
      return;
    }
    const template = findTemplateByCode(templateCode);
    if (template) {
      applyRuleTemplate(template);
    }
  }

  function insertRuleConfigTemplate() {
    const template = findTemplateByCode(selectedTemplateCode.value || formModel.ruleCode);
    if (!template) {
      message.warning('请选择后端规则模板');
      return;
    }
    formModel.ruleConfig = template.ruleConfig;
  }

  function insertTemplateParams() {
    const template = findTemplateByCode(selectedTemplateCode.value || formModel.ruleCode);
    if (template) {
      applyRuleTemplate(template);
      return;
    }

    const inferredParams = inferTemplateParamsFromRuleConfig(formModel.ruleConfig);
    if (inferredParams.length === 0) {
      message.warning('请选择后端规则模板，或先从后端模板生成规则配置');
      return;
    }

    templateParamsList.value = inferredParams;
    message.info('已根据规则配置中的占位符生成参数模板');
  }

  function handleRuleCodeBlur() {
    if (!formModel.ruleConfig) {
      insertRuleConfigTemplate();
    }
    if (templateParamsList.value.length === 0) {
      const template = findTemplateByCode(formModel.ruleCode);
      if (template) {
        applyRuleTemplate(template);
      }
    }
  }

  // 校验失败定位：错误文案含「规则编码/规则名称/规则类型」属第 1 步（基本信息），其余（规则配置/模板参数）归第 2 步
  function resolveErrorStep(errorText: string) {
    const baseInfoKeywords = ['规则编码', '规则名称', '规则类型'];
    return baseInfoKeywords.some((keyword) => errorText.includes(keyword)) ? 0 : 1;
  }

  function handleOk() {
    if (!skeletonReady.value) {
      message.warning('规则骨架未加载，无法保存映射规则');
      return;
    }
    const payload: MappingRulePayload = {
      ...formModel,
      templateParams: JSON.stringify(templateParamsList.value, null, 2),
    };

    let error = '';
    try {
      error = validateRulePayload(payload);
    } catch (e) {
      // 规则配置/模板参数 JSON 解析异常（parseJsonStrict 抛出）同样归入第 2 步定位
      error = e instanceof Error ? e.message : '规则配置不是合法 JSON';
    }
    if (error) {
      currentStep.value = resolveErrorStep(error);
      message.warning(error);
      return;
    }

    payload.ruleConfig = formatJson(payload.ruleConfig);
    emit('save', payload);
    emit('update:open', false);
  }

  watch(
    () => props.open,
    async (open) => {
      if (open) {
        // 每次打开回到第 1 步；关闭由 destroy-on-hidden 销毁步骤内容
        currentStep.value = 0;
        await ensureSkeletonsLoaded();
        resetForm();
        loadRuleTemplates();
      }
    },
  );
</script>

<style scoped lang="less">
  .rule-builder-layout {
    /* 三步向导：步骤条固定不伸缩，内容区随步骤切换，滚动交给弹窗 body（modalBodyStyle） */
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }

  /* 步骤头：SpASteps 原生面板步骤条（三态原生观感），对齐任务向导配方 */
  .rule-builder-steps {
    flex: 0 0 auto;
    min-width: 0;
  }

  /* 内容区 section head：左侧步骤名与步数文案；第三步即预览，右侧不设辅助按钮 */
  .rule-builder-section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 0 12px;
  }

  .rule-builder-section-info {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
  }

  .rule-builder-section-title {
    color: var(--sp-color-text-primary);
    font-size: var(--sp-font-size-body-3);
    font-weight: var(--sp-font-weight-600);
  }

  .rule-builder-section-meta {
    color: var(--sp-color-text-secondary);
    font-size: var(--sp-font-size-caption);
  }

  .rule-builder-step {
    min-width: 0;
    min-height: 0;
  }

  .rule-builder-preview {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  .rule-builder-block {
    margin-top: 16px;
  }

  .rule-builder-block__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 8px;
  }

  .rule-builder-block__meta {
    min-width: 0;
  }

  .rule-builder-block__title {
    display: block;
    color: var(--sp-color-text-primary);
    font-size: 13px;
    font-weight: 600;
    line-height: 20px;
  }

  .rule-builder-block__hint {
    display: block;
    margin-top: 2px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .rule-builder-block__actions {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-shrink: 0;
  }

  .rule-builder-block__count {
    flex-shrink: 0;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  /* 规则配置 JSON 只读展示：原生 pre 不可编辑，保留滚动与等宽排版 */
  .rule-builder-code {
    margin: 0;
    max-height: 320px;
    overflow-y: auto;
    padding: 10px 12px;
    border-radius: var(--sp-border-radius-medium);
    background: var(--sp-color-fill-subtle);
    color: var(--sp-color-text-secondary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    line-height: 20px;
    white-space: pre;
  }

  .rule-builder-block__empty {
    margin: 0;
    padding: 10px 12px;
    border-radius: var(--sp-border-radius-medium);
    background: var(--sp-color-fill-subtle);
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  /* 「实时」徽标：teal 无浅底语义令牌。文字用 --sp-color-solid-teal（浅色 #006d60，深色 #0b7d72）；
     背景裸值 rgba(0, 109, 96, 0.08) 近似设计稿 --ds-teal-soft，深浅主题下均协调（配方对齐规则模板弹窗） */
  .rule-builder-live-badge {
    flex-shrink: 0;
    color: var(--sp-color-solid-teal);
    background: rgba(0, 109, 96, 0.08);
    border-color: transparent;
    font-weight: 600;
  }

  .rule-builder-preview__body {
    flex: 1 1 auto;
    min-height: 0;
  }

  .rule-builder-preview__note {
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid var(--sp-color-border-weak);
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  /* 底部一行（对齐任务向导 modal footer 配方）：左进度文案 tertiary、右按钮组 */
  .rule-builder-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
  }

  .rule-builder-footer__meta {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }
</style>
