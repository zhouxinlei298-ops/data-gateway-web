<template>
  <SpAModal
    :open="open"
    :width="modalStyle.width"
    :styles="{ body: modalBodyStyle }"
    title-align="start"
    destroy-on-hidden
    @cancel="handleClose"
  >
    <template #title>
      <div class="rule-template-head">
        <div class="rule-template-head__text">
          <span class="rule-template-head__title">{{ title }}</span>
          <span class="rule-template-head__subtitle">字段转换规则模板</span>
        </div>
        <div class="rule-template-head__actions">
          <SpATag class="rule-template-head__badge">结构锁定</SpATag>
        </div>
      </div>
    </template>
    <div class="rule-builder-layout">
      <!-- 步骤头：SpASteps 原生面板步骤条（type=panel size=small），三步定义见 stepItems，点击步骤回看走 setCurrent 链路 -->
      <SpASteps class="rule-template-steps" type="panel" size="small" :current="currentStep" :items="stepItems" @change="setCurrent" />
      <!-- 内容区 section head：左侧步骤名与步数文案；第三步即预览，头部「预览表单」按钮移除 -->
      <div class="rule-template-section-head">
        <div class="rule-template-section-info">
          <span class="rule-template-section-title">{{ stepItems[currentStep]?.title }}</span>
          <span class="rule-template-section-meta">第 {{ currentStep + 1 }} 步，共 {{ stepItems.length }} 步</span>
        </div>
      </div>
      <!-- 第 1 步：基本信息（模板编码/名称/规则类型/规则骨架/排序/状态/备注，字段不增不减仅重排） -->
      <SpAForm v-if="currentStep === 0" :model="formModel" layout="vertical">
        <SpARow :gutter="16">
          <SpACol :span="12">
            <SpAFormItem name="templateCode" label="模板编码" required>
              <SpAInput v-model:value="formModel.templateCode" placeholder="请输入模板编码" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="templateName" label="模板名称" required>
              <SpAInput v-model:value="formModel.templateName" placeholder="请输入模板名称" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="ruleType" label="规则类型" required>
              <SpASelect
                v-model:value="formModel.ruleType"
                placeholder="请选择规则类型"
                :disabled="isPersistedTemplate"
                :options="ruleTypeOptions"
                @change="handleRuleTypeChange"
              />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="sort" label="排序">
              <SpAInputNumber v-model:value="formModel.sort" :min="0" placeholder="请输入排序" :style="{ width: '100%' }" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="status" label="状态" required>
              <SpASwitch v-model:value="formModel.status" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="24">
            <SpADivider title-placement="left">规则骨架</SpADivider>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem required>
              <template #label>
                <span class="rule-field-label">
                  {{ skeletonConfig.typeLabel || '规则结构' }}
                  <SpATooltip v-if="currentSubtype.description" placement="top" :title="currentSubtype.description">
                    <SpIcon name="QuestionCircleOutlined" class="rule-field-help" />
                  </SpATooltip>
                </span>
              </template>
              <SpASelect
                :value="currentSubtype.value"
                placeholder="请选择规则结构"
                :disabled="isPersistedTemplate"
                :options="skeletonConfig.subtypes"
                @change="handleSubtypeChange"
              />
            </SpAFormItem>
          </SpACol>
          <SpACol v-for="field in currentSubtype.fields" :key="field.name" :span="field.component === 'textarea' ? 24 : 12">
            <SpAFormItem required>
              <template #label>
                <span class="rule-field-label">
                  {{ field.label }}
                  <SpATooltip v-if="field.help" placement="top" :title="field.help">
                    <SpIcon name="QuestionCircleOutlined" class="rule-field-help" />
                  </SpATooltip>
                </span>
              </template>
              <SpASelect
                v-if="field.component === 'select'"
                :value="String(skeletonState[field.name] || '')"
                disabled
                placeholder="请选择"
                :options="getSkeletonFieldOptions(field)"
              />
              <SpASelect
                v-else-if="field.component === 'tags'"
                :value="getArraySkeletonValue(field.name)"
                mode="tags"
                disabled
                :placeholder="field.placeholder"
              />
              <SpATextarea
                v-else-if="field.component === 'textarea'"
                :value="String(skeletonState[field.name] || '')"
                :auto-size="{ minRows: 2, maxRows: 4 }"
                :placeholder="field.placeholder"
                readonly
              />
              <SpAInput v-else :value="String(skeletonState[field.name] || '')" :placeholder="field.placeholder" readonly />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="24">
            <SpAFormItem name="remark" label="备注">
              <SpATextarea v-model:value="formModel.remark" :auto-size="{ minRows: 2, maxRows: 4 }" placeholder="请输入备注" />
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
              <span class="rule-builder-block__hint">由规则骨架生成，不可手改</span>
            </div>
          </header>
          <pre v-if="formModel.ruleConfig" class="rule-builder-code">{{ formattedRuleConfig }}</pre>
          <p v-else class="rule-builder-block__empty">选择规则骨架后自动生成</p>
        </div>
        <div class="rule-builder-block">
          <header class="rule-builder-block__header">
            <div class="rule-builder-block__meta">
              <span class="rule-builder-block__title">
                <span class="rule-field-label">
                  模板参数
                  <SpATooltip
                    placement="top"
                    title="参数名和类型跟随规则骨架锁定，标签、必填、占位提示、选项和默认值可调整。切换到第 3 步「预览确认」实时预览参数表单渲染效果。"
                  >
                    <SpIcon name="QuestionCircleOutlined" class="rule-field-help" />
                  </SpATooltip>
                </span>
              </span>
              <span class="rule-builder-block__hint">用于生成上方占位符</span>
            </div>
            <span class="rule-builder-block__count">{{ templateParamsList.length }} 个参数</span>
          </header>
          <TemplateParamsEditor
            v-model="templateParamsList"
            definition-mode
            schema-locked
            :column-tooltips="{
              defaultValue: '默认值来源：DefaultValueRule.type=STATIC，缺值时直接使用 value。',
            }"
          />
        </div>
      </div>
      <!-- 第 3 步：预览确认（模板参数实时渲染，原抽屉内容迁移为步骤主内容，抽屉已移除） -->
      <div v-else class="rule-builder-preview">
        <header class="rule-builder-block__header">
          <div class="rule-builder-block__meta">
            <span class="rule-builder-block__title">规则参数渲染结果</span>
            <span class="rule-builder-block__hint">模板参数变更后实时刷新</span>
          </div>
          <SpATag class="rule-builder-live-badge">实时</SpATag>
        </header>
        <div class="rule-builder-preview__body">
          <TemplateParamsPreviewForm :params="templateParamsList" />
        </div>
        <div v-if="previewSample" class="rule-builder-preview__sample">
          <span>应用示例</span>
          <b>{{ previewSample }}</b>
        </div>
        <div class="rule-builder-preview__note">预览只验证参数和表单结构，不执行真实数据转换。</div>
      </div>
    </div>
    <!-- 底部一行（对齐任务向导 u-wizard-modal__footer 配方）：左侧步骤进度，右侧「关闭 | 上一步 | 下一步/提交」 -->
    <template #footer>
      <div class="rule-template-footer">
        <span class="rule-template-footer__meta">步骤 {{ currentStep + 1 }} / {{ stepItems.length }}</span>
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
  import { listSkeletons, MappingRuleTemplateVO } from '@/api/mapping-rule-template';
  import {
    buildRuleConfigFromSkeleton,
    formatJson,
    getActiveRuleTypeOptions,
    getDefaultRuleType,
    getRuleSkeletonConfig,
    getRuleSkeletonSubtype,
    normalizeRuleSkeletonState,
    parseRuleSkeletonState,
    parseTemplateParams,
    RuleSkeletonState,
    setRuleSkeletonConfigs,
    syncTemplateParamsWithRuleConfig,
    TemplateParam,
    validateRulePayload,
    RuleTypeOption,
  } from '@/views/rule-management/mapping-rule-management/utils';
  import TemplateParamsEditor from '@/views/rule-management/mapping-rule-management/module/TemplateParamsEditor.vue';
  import TemplateParamsPreviewForm from '@/views/rule-management/mapping-rule-management/module/TemplateParamsPreviewForm.vue';

  const props = defineProps<{
    open: boolean;
    title: string;
    data?: Partial<MappingRuleTemplateVO>;
  }>();

  const emit = defineEmits<{
    (event: 'update:open', value: boolean): void;
    (event: 'save', value: MappingRuleTemplateVO): void;
  }>();

  const formModel = reactive<MappingRuleTemplateVO>({
    templateCode: '',
    templateName: '',
    ruleType: getDefaultRuleType(),
    ruleConfig: '',
    templateParams: '',
    sort: 0,
    status: true,
    remark: '',
  });
  const templateParamsList = ref<TemplateParam[]>([]);
  const skeletonLoaded = ref(false);
  const skeletonLoadError = ref(false);
  const ruleTypeOptions = ref<RuleTypeOption[]>(getActiveRuleTypeOptions());
  const skeletonState = reactive<RuleSkeletonState>({});
  const modalStyle = {
    // 三步向导沿用原单栏档位：宽度保持 min(1000px, 92vw)，给步骤条与两列字段栅格留足空间
    width: 'min(1000px, 92vw)',
  };
  const modalBodyStyle: CSSProperties = {
    height: 'min(640px, calc(100vh - 220px))',
    maxHeight: 'calc(80vh - 120px)',
    overflow: 'auto',
  };
  // 向导三步定义：步骤头、内容区 section head 与底部进度文案共用
  const stepItems = [
    { key: 'base-info', title: '基本信息', content: '填写模板基础信息并选定规则骨架' },
    { key: 'rule-config', title: '规则配置与参数', content: '查看规则配置 JSON，维护模板参数' },
    { key: 'preview-confirm', title: '预览确认', content: '预览模板参数表单渲染效果' },
  ];
  const currentStep = ref(0);
  const skeletonConfig = computed(() => getRuleSkeletonConfig(formModel.ruleType));
  const currentSubtype = computed(() => getRuleSkeletonSubtype(formModel.ruleType, skeletonState));
  const currentSkeletonFields = computed(() => currentSubtype.value.fields || []);
  const isPersistedTemplate = computed(() => Boolean(formModel.id));
  const skeletonReady = computed(() => !skeletonLoadError.value && ruleTypeOptions.value.length > 0);

  const previewSample = computed(() => {
    const fieldNames = currentSkeletonFields.value.map((field) => field.name);
    if (fieldNames.includes('scale')) {
      const scaleParam = templateParamsList.value.find((param) => param.name === 'scale');
      const scale = Number(scaleParam?.defaultValue);
      const validScale = Number.isInteger(scale) && scale >= 0 && scale <= 6 ? scale : 2;
      return `1250.358 → ${(1250.358).toFixed(validScale)}`;
    }
    if (fieldNames.includes('sourcePattern') && fieldNames.includes('targetPattern')) {
      return '20261214 → 2026-12-14';
    }
    return '';
  });

  // 步骤导航：上一步/下一步钳位换步；点击步骤条回看走 setCurrent（对齐 TransformTaskForm 链路），校验统一在提交时做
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

  function getSkeletonFieldOptions(field: (typeof currentSubtype.value)['fields'][number]) {
    const options = (field.options || []).map((item) => ({ ...item }));
    return field.placeholder ? [{ label: `模板参数 ${field.placeholder}`, value: field.placeholder }, ...options] : options;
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
        message.error('规则骨架为空，无法新建或编辑规则模板');
      }
    } catch {
      setRuleSkeletonConfigs([]);
      skeletonLoadError.value = true;
      message.error('规则骨架加载失败，无法新建或编辑规则模板');
    } finally {
      ruleTypeOptions.value = getActiveRuleTypeOptions();
      skeletonLoaded.value = true;
    }
  }

  function resetForm() {
    const defaultRuleType = getDefaultRuleType();
    Object.assign(formModel, {
      id: props.data?.id,
      templateCode: props.data?.templateCode || '',
      templateName: props.data?.templateName || '',
      ruleType: ruleTypeOptions.value.some((item) => item.value === props.data?.ruleType) ? props.data?.ruleType : defaultRuleType,
      ruleConfig: props.data?.ruleConfig || '',
      templateParams: props.data?.templateParams || '',
      sort: props.data?.sort ?? 0,
      status: props.data?.status ?? true,
      remark: props.data?.remark || '',
    });

    resetSkeletonState(parseRuleSkeletonState(formModel.ruleType, formModel.ruleConfig));
    rebuildRuleConfig(false);
    try {
      templateParamsList.value = parseTemplateParams(formModel.templateParams);
    } catch {
      templateParamsList.value = [];
    }
    syncTemplateParams();
  }

  function handleRuleTypeChange() {
    if (!ruleTypeOptions.value.some((item) => item.value === formModel.ruleType)) {
      formModel.ruleType = getDefaultRuleType();
    }
    resetSkeletonState(parseRuleSkeletonState(formModel.ruleType));
    rebuildRuleConfig();
  }

  function handleSubtypeChange(value: unknown) {
    const nextState = { ...skeletonState };
    if (skeletonConfig.value.typeField) {
      nextState[skeletonConfig.value.typeField] = String(value || '');
    } else {
      nextState.operator = String(value || '');
    }
    resetSkeletonState(normalizeRuleSkeletonState(formModel.ruleType, nextState));
    rebuildRuleConfig();
  }

  function getArraySkeletonValue(name: string) {
    const value = skeletonState[name];
    return Array.isArray(value) ? value : value ? [String(value)] : [];
  }

  function resetSkeletonState(nextState: RuleSkeletonState) {
    Object.keys(skeletonState).forEach((key) => delete skeletonState[key]);
    Object.assign(skeletonState, nextState);
  }

  function rebuildRuleConfig(shouldSyncParams = true) {
    formModel.ruleConfig = buildRuleConfigFromSkeleton(formModel.ruleType, skeletonState);
    if (shouldSyncParams) {
      syncTemplateParams();
    }
  }

  function syncTemplateParams() {
    templateParamsList.value = syncTemplateParamsWithRuleConfig(
      formModel.ruleConfig,
      templateParamsList.value,
      currentSkeletonFields.value,
    );
  }

  // 只读展示：与编辑器 json 模式同款的两空格格式化，解析失败时按原字符串呈现。
  const formattedRuleConfig = computed(() => {
    try {
      return JSON.stringify(JSON.parse(formModel.ruleConfig), null, 2);
    } catch {
      return formModel.ruleConfig;
    }
  });

  // 校验失败定位：错误文案含「规则编码/规则名称/规则类型」属第 1 步（基本信息），其余（规则配置 JSON/模板参数）归第 2 步
  function resolveErrorStep(errorText: string) {
    const baseInfoKeywords = ['规则编码', '规则名称', '规则类型'];
    return baseInfoKeywords.some((keyword) => errorText.includes(keyword)) ? 0 : 1;
  }

  function handleOk() {
    if (!skeletonReady.value) {
      message.warning('规则骨架未加载，无法保存规则模板');
      return;
    }
    rebuildRuleConfig();
    const payload: MappingRuleTemplateVO = {
      ...formModel,
      templateParams: JSON.stringify(templateParamsList.value, null, 2),
    };
    let error = '';
    try {
      error = validateRulePayload({
        ruleCode: payload.templateCode,
        ruleName: payload.templateName,
        ruleType: payload.ruleType,
        ruleConfig: payload.ruleConfig,
        templateParams: payload.templateParams,
        status: payload.status,
      });
    } catch (e) {
      // 规则配置/模板参数 JSON 解析异常（parseJsonStrict 抛出）同样归入第 2 步定位
      error = e instanceof Error ? e.message : '规则配置不是合法 JSON';
    }
    if (error) {
      currentStep.value = resolveErrorStep(error);
      message.warning(error.replace('规则编码', '模板编码').replace('规则名称', '模板名称'));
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
      }
    },
    { immediate: true },
  );
</script>

<style scoped lang="less">
  .rule-template-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    /* 避开弹窗右上角关闭按钮的绝对定位区域 */
    padding-right: 40px;
  }

  .rule-template-head__text {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
  }

  .rule-template-head__title {
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-size: 16px;
    font-weight: 600;
    line-height: 24px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .rule-template-head__subtitle {
    flex-shrink: 0;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 20px;
    white-space: nowrap;
  }

  .rule-template-head__actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  /* 「结构锁定」徽标：primary 语义，soft 底 + strong 字（对应设计稿 u-tag--primary 配方；
     --sp-primary-1 / --sp-primary-7 出自 design-tokens semantic-tokens.less） */
  .rule-template-head__badge {
    flex-shrink: 0;
    color: var(--sp-primary-7);
    background: var(--sp-primary-1);
    border-color: transparent;
    font-weight: 600;
  }

  .rule-builder-layout {
    /* 三步向导：步骤条固定不伸缩，内容区随步骤切换，滚动交给弹窗 body（modalBodyStyle） */
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }

  /* 步骤头：SpASteps 原生面板步骤条（三态原生观感），对齐任务向导配方 */
  .rule-template-steps {
    flex: 0 0 auto;
    min-width: 0;
  }

  /* 内容区 section head：左侧步骤名与步数文案；第三步即预览，右侧不设辅助按钮 */
  .rule-template-section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 0 12px;
  }

  .rule-template-section-info {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
  }

  .rule-template-section-title {
    color: var(--sp-color-text-primary);
    font-size: var(--sp-font-size-body-3);
    font-weight: var(--sp-font-weight-600);
  }

  .rule-template-section-meta {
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

  /* label 旁问号提示：tooltip 承接原块级 help 段落，不占纵向空间（写法对齐 FieldMappingEditModal） */
  .rule-field-label {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  .rule-field-help {
    color: var(--sp-color-text-tertiary);
    cursor: help;
  }

  /* 「实时」徽标：teal 无浅底语义令牌。文字用 --sp-color-solid-teal（浅色 #006d60，与设计稿
     --ds-teal-text 同值；深色 #0b7d72）；背景裸值 rgba(0, 109, 96, 0.08) 近似设计稿
     --ds-teal-soft（浅色 #e8fffb / antd palette cyan-1 #e6fffb 相近），深浅主题下均协调 */
  .rule-builder-live-badge {
    flex-shrink: 0;
    color: var(--sp-color-solid-teal);
    background: rgba(0, 109, 96, 8%);
    border-color: transparent;
    font-weight: 600;
  }

  .rule-builder-preview__body {
    flex: 1 1 auto;
    min-height: 0;
  }

  .rule-builder-preview__sample {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 14px;
    padding: 10px 12px;
    border-radius: var(--sp-border-radius-medium);
    background: var(--sp-color-fill-subtle);

    span {
      flex-shrink: 0;
      color: var(--sp-color-text-tertiary);
      font-size: 12px;
    }

    b {
      overflow: hidden;
      color: var(--sp-color-text-primary);
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Courier New', monospace;
      font-size: 12px;
      line-height: 20px;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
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
  .rule-template-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
  }

  .rule-template-footer__meta {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }
</style>
