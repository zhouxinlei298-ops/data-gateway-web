<template>
  <SpAModal :open="open" :width="modalWidth" :styles="{ body: modalBodyStyle }" title-align="start" destroy-on-hidden @cancel="close">
    <SchemaRuleHelpModal v-model:open="helpVisible" />
    <SpAModal
      :open="!!pendingKind || !!pendingType"
      :width="440"
      title="切换后需要重新填写内容"
      destroy-on-hidden
      cancel-text="取消"
      ok-text="确认切换"
      @cancel="cancelSwitch"
      @ok="confirmSwitch"
    >
      <p class="srt-switch-confirm"> 切换{{ pendingKind ? '骨架' : '模板类型' }}后，已填写的内容会按新类型重置，需要重新填写。 </p>
    </SpAModal>
    <template #title>
      <div class="srt-wizard-head">
        <div class="srt-wizard-head__text">
          <span class="srt-wizard-head__title">{{ title }}</span>
          <span class="srt-wizard-head__subtitle">结构规则模板</span>
        </div>
        <div class="srt-wizard-head__actions">
          <SpATag v-if="locked" class="srt-wizard-head__badge">结构锁定</SpATag>
        </div>
      </div>
    </template>
    <div class="srt-wizard">
      <SpASteps class="srt-wizard__steps" type="panel" size="small" :current="currentStep" :items="stepItems" @change="setCurrent" />
      <div class="srt-wizard__section">
        <div class="srt-wizard__section-info">
          <span class="srt-wizard__section-title">{{ stepItems[currentStep]?.title }}</span>
          <span class="srt-wizard__section-meta">第 {{ currentStep + 1 }} 步，共 {{ stepItems.length }} 步</span>
        </div>
      </div>
      <SpAlert v-if="loadError" type="error" show-icon :title="loadError" />
      <div v-if="errorSummary" ref="errorRef" class="srt-wizard__summary" role="alert" tabindex="-1">
        {{ errorSummary }}
      </div>

      <!-- 第 1 步：选类型 -->
      <SpAForm v-if="currentStep === 0" :model="form" layout="vertical">
        <SpAlert v-if="dependent" type="info" show-icon class="srt-dependent-tip">
          已有 {{ dependentLabel }} 在使用这个模板：名称、规约方、排序、备注可改，骨架与填写内容不能修改。需要调整？复制为新模板，再到引用情况里切换引用。
          <template #action>
            <SpAButton size="small" color="primary" variant="solid" @click="emit('requestCopy')">去复制</SpAButton>
          </template>
        </SpAlert>
        <SpARow :gutter="16">
          <SpACol :xs="24" :md="12">
            <SpAFormItem label="模板名称" required :help="nameError || undefined" :validate-status="nameError ? 'error' : undefined">
              <SpAInput v-model:value="form.templateName" :disabled="readonlyAll" placeholder="请输入模板名称" @blur="checkOccupancy" />
            </SpAFormItem>
          </SpACol>
          <SpACol :xs="24" :md="12">
            <SpAFormItem label="规约方">
              <SpASelect
                :value="form.vendorName ? [form.vendorName] : []"
                mode="tags"
                :options="vendorOptions"
                allow-clear
                show-search
                placeholder="留空即通用"
                :disabled="readonlyAll"
                @change="onVendorChange"
              />
            </SpAFormItem>
          </SpACol>
          <SpACol :xs="24" :md="12">
            <SpAFormItem label="骨架" required>
              <template #extra>
                <SpAButton class="srt-help-link" type="link" size="small" @click="helpVisible = true">使用帮助</SpAButton>
              </template>
              <SpASelect
                :value="form.schemaKind"
                :options="kindOptions"
                :disabled="locked"
                placeholder="请选择骨架"
                @change="requestKind"
              />
            </SpAFormItem>
          </SpACol>
          <SpACol :xs="24" :md="12">
            <SpAFormItem label="模板编码" required :help="codeHelp" :validate-status="codeErrorText ? 'error' : undefined">
              <div class="srt-code-field">
                <span class="srt-code-field__prefix" :title="codePrefix">{{ codePrefix }}</span>
                <SpAInput
                  v-model:value="form.codeSuffix"
                  class="srt-code-field__input"
                  :disabled="locked"
                  placeholder="CUSTOM"
                  @blur="checkOccupancy"
                />
              </div>
            </SpAFormItem>
          </SpACol>
          <SpACol :span="24">
            <SpAFormItem class="srt-type-field" label="模板类型" required help="卡片文案来自模板类型声明；创建后锁定">
              <SpOptionCardGroup
                :columns="Math.max(1, typeOptions.length)"
                :model-value="form.skeletonType"
                :options="typeOptions"
                :disabled="locked"
                aria-label="模板类型"
                @update:model-value="requestType"
              />
            </SpAFormItem>
          </SpACol>
          <SpACol :xs="24" :md="12">
            <SpAFormItem label="排序">
              <SpAInputNumber v-model:value="form.sort" :min="0" :style="{ width: '100%' }" />
            </SpAFormItem>
          </SpACol>
          <SpACol :xs="24" :md="12">
            <SpAFormItem label="状态" :help="dependent ? '已有资源或任务在使用，不能停用' : undefined">
              <SpASwitch v-model:checked="form.status" :disabled="dependent" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="24">
            <SpAFormItem label="备注">
              <SpATextarea v-model:value="form.remark" :auto-size="{ minRows: 2, maxRows: 4 }" placeholder="请输入备注" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="24">
            <SpACollapse class="srt-scope">
              <SpACollapsePanel key="scope" header="适用范围">
                <div class="srt-scope__row">
                  <span class="srt-scope__label">资源角色</span>
                  <SpACheckbox v-model:checked="form.roles.TARGET" :disabled="readonlyAll || dependent">目标资源</SpACheckbox>
                  <SpACheckbox v-model:checked="form.roles.SOURCE" :disabled="readonlyAll || dependent">源资源</SpACheckbox>
                </div>
                <div class="srt-scope__row">
                  <span class="srt-scope__label">资源形式</span>
                  <SpACheckbox v-model:checked="form.forms.http" :disabled="readonlyAll || dependent">接口</SpACheckbox>
                  <SpACheckbox v-model:checked="form.forms.database" :disabled="readonlyAll || dependent">库表</SpACheckbox>
                </div>
                <p class="srt-scope__hint">都不勾选表示不限；选中模板是否出现在下拉中由它决定。</p>
              </SpACollapsePanel>
            </SpACollapse>
          </SpACol>
        </SpARow>
      </SpAForm>

      <!-- 第 2 步：填写内容（表单由骨架声明渲染） -->
      <div v-else-if="currentStep === 1" class="srt-step">
        <SpAlert v-if="dependent" type="info" show-icon>
          已有 {{ dependentLabel }} 在使用这个模板，填写内容不能修改。需要调整？复制为新模板，再到引用情况里切换引用。
          <template #action>
            <SpAButton size="small" color="primary" variant="solid" @click="emit('requestCopy')">去复制</SpAButton>
          </template>
        </SpAlert>
        <div v-if="typeOptions.length > 1 && !readonlyStep2" class="srt-type-switch">
          <span class="srt-type-switch__label">模板类型</span>
          <SpAButton
            v-for="item in typeOptions"
            :key="item.value"
            size="small"
            :color="item.value === form.skeletonType ? 'primary' : undefined"
            :variant="item.value === form.skeletonType ? 'solid' : 'outlined'"
            @click="requestType(item.value)"
          >
            {{ item.label }}
          </SpAButton>
        </div>
        <SkeletonSlotForm
          v-if="fields.length"
          v-model:config="config"
          :fields="fields"
          :readonly="readonlyStep2"
          :submitted="step2Submitted"
        />
        <SpEmptyState v-else title="请先选择模板类型" compact />
      </div>

      <!-- 第 3 步：确认（左生成内容只读，右一句话说明） -->
      <div v-else class="srt-step">
        <SpARow :gutter="16">
          <SpACol :xs="24" :md="14">
            <div class="srt-panel">
              <div class="srt-panel__head">
                <b class="srt-panel__title">系统生成的内容</b>
                <span class="srt-panel__hint">由模板类型和填写内容生成，不可手改</span>
              </div>
              <pre v-if="definitionText" class="srt-panel__code">{{ definitionText }}</pre>
              <p v-else class="srt-panel__empty">{{ previewLoading ? '正在生成…' : '暂未生成内容' }}</p>
            </div>
          </SpACol>
          <SpACol :xs="24" :md="10">
            <div class="srt-panel">
              <div class="srt-panel__head">
                <b class="srt-panel__title">一句话说明</b>
                <span class="srt-panel__hint">同时显示在资源页面选中模板之后</span>
              </div>
              <p class="srt-panel__summary">{{ summaryText || '暂未生成说明' }}</p>
              <dl class="srt-panel__meta">
                <div class="srt-panel__meta-item">
                  <dt class="srt-panel__meta-label">适用范围</dt>
                  <dd class="srt-panel__meta-value">{{ scopeText }}</dd>
                </div>
                <div class="srt-panel__meta-item">
                  <dt class="srt-panel__meta-label">规约方</dt>
                  <dd class="srt-panel__meta-value">{{ form.vendorName || '通用' }}</dd>
                </div>
                <div v-if="form.derivedFromCode" class="srt-panel__meta-item">
                  <dt class="srt-panel__meta-label">复制来源</dt>
                  <dd class="srt-panel__meta-value srt-panel__meta-value--mono">{{ form.derivedFromCode }}</dd>
                </div>
              </dl>
            </div>
          </SpACol>
        </SpARow>
        <SpAlert v-if="previewError" type="error" show-icon :title="previewError" />
        <SpAlert
          v-else-if="previewResult && !previewResult.valid"
          type="warning"
          show-icon
          :title="previewResult.message || '生成内容未通过校验'"
        />
      </div>
    </div>
    <template #footer>
      <div class="srt-wizard-footer">
        <span class="srt-wizard-footer__meta">步骤 {{ currentStep + 1 }} / {{ stepItems.length }}</span>
        <SpASpace size="small">
          <SpAButton @click="close">关闭</SpAButton>
          <SpAButton :disabled="currentStep <= 0" @click="goPrev">上一步</SpAButton>
          <SpAButton v-if="currentStep < stepItems.length - 1" color="primary" variant="solid" :disabled="nextDisabled" @click="goNext">
            下一步
          </SpAButton>
          <SpAButton v-else color="primary" variant="solid" :disabled="!canSubmit" :loading="submitting" @click="submit"> 提交 </SpAButton>
        </SpASpace>
      </div>
    </template>
  </SpAModal>
</template>

<script setup lang="ts">
  import { computed, nextTick, reactive, ref, watch } from 'vue';
  import type { CSSProperties } from 'vue';
  import { message } from 'antdv-next';
  import { SpACollapse, SpACollapsePanel, SpOptionCardGroup } from '@sparkzxl/ui-components';
  import {
    preview,
    save,
    update,
    type EnvelopeField,
    type SchemaRuleTemplateInput,
    type SchemaRuleTemplateVO,
    type SlotConfig,
  } from '@/api/schema-rule-template';
  import { codeError, defaultConfig, envelopeError, errorText, kindLabel, kinds, referenceLabel, scopeLabel, slotError } from '../utils';
  import { useSkeletonRegistry } from './skeleton-registry';
  import SchemaRuleHelpModal from './SchemaRuleHelpModal.vue';
  import SkeletonSlotForm from './SkeletonSlotForm.vue';

  const props = defineProps<{
    open: boolean;
    title: string;
    kind: string;
    vendors: string[];
    data?: SchemaRuleTemplateVO;
    copy?: boolean;
  }>();

  const emit = defineEmits<{
    (event: 'update:open', value: boolean): void;
    (event: 'saved', value: SchemaRuleTemplateInput): void;
    (event: 'requestCopy'): void;
  }>();

  type PreviewBody = Parameters<typeof preview>[0];

  /** 适用范围默认值按骨架给（骨架固定四条；模板类型清单不写死）。 */
  const SCOPE_DEFAULTS: Record<string, { roles: string[]; forms: string[] }> = {
    REQUEST_DATA: { roles: ['TARGET', 'SOURCE'], forms: ['http'] },
    RESPONSE_RESULT: { roles: ['TARGET'], forms: ['http'] },
    RESPONSE_DATA: { roles: ['TARGET'], forms: ['http'] },
    TARGET_PARAM_RULE: { roles: [], forms: [] },
  };
  const STEP1_KEYWORDS = ['模板编码', '编码已被', '编码格式', '模板名称', '名称已被', '模板类型', '骨架', '规约方', '排序'];
  const STEP2_KEYWORDS = ['填写内容', '配置项', '字段', '来源', '结构'];

  const registry = useSkeletonRegistry();
  const modalWidth = 'min(1000px, 92vw)';
  const modalBodyStyle: CSSProperties = {
    maxHeight: 'calc(100vh - 220px)',
    overflow: 'auto',
  };
  const stepItems = [
    { key: 'pick-type', title: '选类型', content: '填写模板基础信息并选定模板类型' },
    { key: 'fill-content', title: '填写内容', content: '按模板类型声明逐项填写' },
    { key: 'confirm', title: '确认', content: '核对生成内容与一句话说明' },
  ];

  const helpVisible = ref(false);
  const currentStep = ref(0);
  const step1Submitted = ref(false);
  const step2Submitted = ref(false);
  const nameTouched = ref(false);
  const codeTouched = ref(false);
  const occupancy = ref('');
  const errorSummary = ref('');
  const errorRef = ref<HTMLDivElement>();
  const pendingKind = ref('');
  const pendingType = ref('');
  const previewLoading = ref(false);
  const previewError = ref('');
  const previewResult = ref<{ definition: string; summary: string; valid: boolean; message?: string }>();
  const submitting = ref(false);

  const form = reactive({
    id: undefined as string | undefined,
    templateName: '',
    vendorName: '',
    schemaKind: '',
    skeletonType: '',
    codeSuffix: '',
    sort: 0,
    status: true,
    remark: '',
    derivedFromCode: '',
    roles: { TARGET: false, SOURCE: false },
    forms: { http: false, database: false },
  });
  const config = ref<SlotConfig>({});

  const loadError = registry.loadError;
  const skeletonReady = computed(() => !loadError.value && registry.skeletons.value.length > 0);
  const locked = computed(() => Boolean(form.id));
  const readonlyAll = computed(() => Boolean(props.data?.builtin) && !props.copy);
  const dependent = computed(() => locked.value && !props.data?.builtin && (props.data?.referenceCount ?? 0) > 0);
  const readonlyStep2 = computed(() => readonlyAll.value || dependent.value);
  const dependentLabel = computed(() => (props.data ? referenceLabel(props.data) : '资源'));
  const kindOptions = computed(() => kinds.map((item) => ({ label: item.label, value: item.value })));
  const typeOptions = computed(() =>
    registry.typesOf(form.schemaKind).map((item) => ({
      value: item.skeletonType,
      label: item.label,
      description: item.description,
    })),
  );
  const fields = computed(() => registry.fieldsOf(form.schemaKind, form.skeletonType));
  const codePrefix = computed(() => (form.schemaKind && form.skeletonType ? `${form.schemaKind}.${form.skeletonType}.` : ''));
  const templateCode = computed(() => `${codePrefix.value}${form.codeSuffix}`);
  const vendorOptions = computed(() => props.vendors.map((name) => ({ label: name, value: name })));

  // 规约方是单值：标签模式下只保留最后一次选择或输入的值
  function onVendorChange(values: unknown) {
    const list = Array.isArray(values) ? values.map((item) => String(item ?? '').trim()).filter(Boolean) : [];
    form.vendorName = list.length ? list[list.length - 1] : '';
  }

  const rolesText = computed(() =>
    Object.entries(form.roles)
      .filter(([, checked]) => checked)
      .map(([key]) => key)
      .join(','),
  );
  const formsText = computed(() =>
    Object.entries(form.forms)
      .filter(([, checked]) => checked)
      .map(([key]) => key)
      .join(','),
  );
  const scopeText = computed(() =>
    scopeLabel({
      applicableRoles: rolesText.value || undefined,
      applicableRpcTypes: formsText.value || undefined,
    } as SchemaRuleTemplateInput),
  );

  const nameError = computed(() => {
    if (!step1Submitted.value && !nameTouched.value) return '';
    if (!form.templateName.trim()) return '请填写模板名称';
    return occupancy.value.includes('名称') ? occupancy.value : '';
  });
  const codeErrorText = computed(() => {
    if (!step1Submitted.value && !codeTouched.value) return '';
    if (!form.codeSuffix.trim()) return '请填写编码第三段';
    const format = codeError(templateCode.value);
    if (format) return format;
    return occupancy.value.includes('编码') ? occupancy.value : '';
  });
  const codeHelp = computed(() => codeErrorText.value || '第三段可改（大写字母、数字、下划线）');

  const envelopeField = computed(() => fields.value.find((field) => field.component === 'field-table'));
  const envelopeIssue = computed(() => {
    const field = envelopeField.value;
    if (!field) return '';
    return envelopeError(field, (config.value[field.name] as EnvelopeField[]) || []);
  });
  const nextDisabled = computed(() => !skeletonReady.value || (currentStep.value === 1 && Boolean(envelopeIssue.value)));
  const definitionText = computed(() => previewResult.value?.definition || '');
  const summaryText = computed(() => previewResult.value?.summary || '');
  const canSubmit = computed(
    () => skeletonReady.value && !readonlyAll.value && !previewLoading.value && !previewError.value && previewResult.value?.valid !== false,
  );

  function splitList(value?: string) {
    return (value || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function applyScope(roles: string | undefined, forms: string | undefined, kind: string, fromSource: boolean) {
    const defaults = SCOPE_DEFAULTS[kind] || { roles: [], forms: [] };
    const roleList = fromSource ? splitList(roles) : defaults.roles;
    const formList = fromSource ? splitList(forms) : defaults.forms;
    form.roles.TARGET = roleList.includes('TARGET');
    form.roles.SOURCE = roleList.includes('SOURCE');
    form.forms.http = formList.includes('http');
    form.forms.database = formList.includes('database');
  }

  function parseConfig(raw?: string): SlotConfig {
    if (!raw) return {};
    try {
      const parsed: unknown = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as SlotConfig) : {};
    } catch {
      return {};
    }
  }

  /** 只提交声明里有的配置项，键名与后端 skeleton_config 一一对应。 */
  function buildSkeletonConfig() {
    const values: SlotConfig = {};
    for (const field of fields.value) {
      const value = config.value[field.name];
      if (value !== undefined) values[field.name] = value;
    }
    return JSON.stringify(values);
  }

  function previewBody(checkOnly: boolean): PreviewBody {
    return {
      // 编辑态排除自身，名称与编码占用检查不把自己的现值判成被占用。
      id: form.id || undefined,
      schemaKind: form.schemaKind,
      skeletonType: form.skeletonType,
      skeletonConfig: buildSkeletonConfig(),
      // 编辑态编码已锁定，占用检查只带名称。
      templateCode: locked.value && checkOnly ? undefined : templateCode.value || undefined,
      templateName: form.templateName.trim() || undefined,
      checkOnly,
    } as PreviewBody;
  }

  async function checkOccupancy() {
    nameTouched.value = true;
    codeTouched.value = true;
    if (readonlyAll.value || !skeletonReady.value) return;
    if (!form.templateName.trim() && !form.codeSuffix.trim()) {
      occupancy.value = '';
      return;
    }
    try {
      const result = await preview(previewBody(true));
      occupancy.value = result.valid ? '' : result.message || '名称或编码已被占用';
    } catch {
      // 占用检查失败不阻塞，保存时由后端兜底。
      occupancy.value = '';
    }
  }

  function hasContent() {
    return Object.values(config.value).some((value) => {
      if (Array.isArray(value)) return value.length > 0;
      return value !== '' && value !== false && value != null;
    });
  }

  function requestKind(value: unknown) {
    const next = String(value || '');
    if (!next || next === form.schemaKind || locked.value || readonlyAll.value) return;
    if (hasContent()) {
      pendingKind.value = next;
      return;
    }
    applyKind(next);
  }

  function requestType(value: unknown) {
    const next = String(value || '');
    if (!next || next === form.skeletonType || locked.value || readonlyAll.value) return;
    if (hasContent()) {
      pendingType.value = next;
      return;
    }
    applyType(next);
  }

  function applyKind(next: string) {
    pendingKind.value = '';
    pendingType.value = '';
    form.schemaKind = next;
    form.skeletonType = registry.typesOf(next)[0]?.skeletonType || '';
    config.value = defaultConfig(fields.value);
    step2Submitted.value = false;
    applyScope(undefined, undefined, next, false);
    if (!locked.value && !form.codeSuffix.trim()) form.codeSuffix = 'CUSTOM';
    occupancy.value = '';
  }

  function applyType(next: string) {
    pendingKind.value = '';
    pendingType.value = '';
    form.skeletonType = next;
    config.value = defaultConfig(fields.value);
    step2Submitted.value = false;
    if (!locked.value && !form.codeSuffix.trim()) form.codeSuffix = 'CUSTOM';
    occupancy.value = '';
  }

  function cancelSwitch() {
    pendingKind.value = '';
    pendingType.value = '';
  }

  function confirmSwitch() {
    if (pendingKind.value) applyKind(pendingKind.value);
    else if (pendingType.value) applyType(pendingType.value);
  }

  function validateStep1() {
    if (!form.templateName.trim()) return '请填写模板名称';
    if (!form.schemaKind || !form.skeletonType) return '请选择骨架与模板类型';
    if (!form.codeSuffix.trim()) return '请填写编码第三段';
    return codeError(templateCode.value);
  }

  function validateStep2() {
    if (!fields.value.length) return '请先选择模板类型';
    for (const field of fields.value) {
      const value = config.value[field.name];
      if (field.component === 'field-table') {
        const rows = (value as EnvelopeField[]) || [];
        if (field.required && !rows.length) return `请填写${field.label}`;
        const issue = envelopeError(field, rows);
        if (issue) return issue;
        continue;
      }
      const issue = slotError(field, value);
      if (issue) return issue;
    }
    return '';
  }

  async function showSummary(text: string) {
    errorSummary.value = text;
    await nextTick();
    errorRef.value?.focus();
  }

  async function loadPreview() {
    previewLoading.value = true;
    previewError.value = '';
    try {
      previewResult.value = await preview(previewBody(false));
    } catch (error) {
      previewResult.value = undefined;
      previewError.value = errorText(error);
    } finally {
      previewLoading.value = false;
    }
  }

  /** 步骤条与上一步/下一步共用：向前走先校验，必填未填进不了下一步。 */
  async function setCurrent(step: number) {
    const next = Math.min(stepItems.length - 1, Math.max(0, step));
    errorSummary.value = '';
    if (next > currentStep.value) {
      if (currentStep.value === 0) {
        step1Submitted.value = true;
        const issue = validateStep1();
        if (issue) {
          await showSummary(issue);
          return;
        }
        await checkOccupancy();
        if (occupancy.value) {
          await showSummary(occupancy.value);
          return;
        }
      }
      if (next > 1) {
        step2Submitted.value = true;
        const issue = validateStep2();
        if (issue) {
          await showSummary(issue);
          return;
        }
        await loadPreview();
      }
    }
    currentStep.value = next;
    if (next === 2 && !previewResult.value && !previewLoading.value) await loadPreview();
  }

  function goPrev() {
    return setCurrent(currentStep.value - 1);
  }

  function goNext() {
    return setCurrent(currentStep.value + 1);
  }

  function resolveErrorStep(text: string) {
    // 配置项相关归第 2 步（那里有只读指引条），编码/名称/类型等归第 1 步，其余按内容问题处理。
    if (STEP2_KEYWORDS.some((keyword) => text.includes(keyword))) return 1;
    return STEP1_KEYWORDS.some((keyword) => text.includes(keyword)) ? 0 : 1;
  }

  function close() {
    emit('update:open', false);
  }

  async function submit() {
    if (submitting.value) return;
    const issue = validateStep1() || validateStep2();
    if (issue) {
      await showSummary(issue);
      return;
    }
    submitting.value = true;
    try {
      const payload: SchemaRuleTemplateInput = {
        id: form.id,
        templateCode: templateCode.value,
        templateName: form.templateName.trim(),
        schemaKind: form.schemaKind,
        skeletonType: form.skeletonType,
        vendorName: form.vendorName.trim() || undefined,
        applicableRoles: rolesText.value || undefined,
        applicableRpcTypes: formsText.value || undefined,
        skeletonConfig: buildSkeletonConfig(),
        derivedFromCode: form.derivedFromCode || undefined,
        sort: form.sort,
        status: form.status,
        remark: form.remark.trim() || undefined,
      };
      const ok = payload.id ? await update(payload) : await save(payload);
      if (ok === false) throw new Error('保存失败，请重试');
      message.success(`模板已${payload.id ? '更新' : '创建'}，可在数据资源的「${kindLabel(payload.schemaKind)}」中选用`);
      emit('saved', payload);
      emit('update:open', false);
    } catch (error) {
      const text = errorText(error);
      currentStep.value = resolveErrorStep(text);
      await showSummary(text);
    } finally {
      submitting.value = false;
    }
  }

  function resetForm() {
    const source = props.data;
    const editing = Boolean(source?.id) && !props.copy;
    const kindsOfSource = registry.typesOf(source?.schemaKind || props.kind);
    form.id = editing ? source?.id : undefined;
    form.templateName = editing ? source?.templateName || '' : props.copy ? `${source?.templateName || ''}（副本）` : '';
    form.vendorName = source?.vendorName || '';
    form.schemaKind = source?.schemaKind || props.kind || kinds[0].value;
    form.skeletonType = kindsOfSource.some((item) => item.skeletonType === source?.skeletonType)
      ? (source?.skeletonType as string)
      : registry.typesOf(form.schemaKind)[0]?.skeletonType || '';
    form.codeSuffix = editing
      ? String(source?.templateCode || '')
          .split('.')
          .slice(2)
          .join('.')
      : props.copy
        ? ''
        : 'CUSTOM';
    form.sort = source?.sort ?? 0;
    form.status = source?.status ?? true;
    form.remark = source?.remark || '';
    form.derivedFromCode = props.copy ? source?.templateCode || '' : source?.derivedFromCode || '';
    applyScope(source?.applicableRoles, source?.applicableRpcTypes, form.schemaKind, Boolean(source));
    config.value = { ...defaultConfig(fields.value), ...parseConfig(source?.skeletonConfig) };
  }

  watch(
    () => props.open,
    async (open) => {
      if (!open) return;
      currentStep.value = 0;
      step1Submitted.value = false;
      step2Submitted.value = false;
      nameTouched.value = false;
      codeTouched.value = false;
      occupancy.value = '';
      errorSummary.value = '';
      pendingKind.value = '';
      pendingType.value = '';
      previewResult.value = undefined;
      previewError.value = '';
      await registry.load();
      resetForm();
    },
    { immediate: true },
  );
</script>

<style scoped lang="less">
  .srt-wizard-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding-right: 40px;
  }

  .srt-wizard-head__text {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
  }

  .srt-wizard-head__title {
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-size: 16px;
    font-weight: 600;
    line-height: 24px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .srt-wizard-head__subtitle {
    flex-shrink: 0;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 20px;
    white-space: nowrap;
  }

  .srt-wizard-head__actions {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 8px;
  }

  .srt-wizard-head__badge {
    flex-shrink: 0;
    color: var(--sp-primary-7);
    background: var(--sp-primary-1);
    border-color: transparent;
    font-weight: 600;
  }

  .srt-wizard {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }

  .srt-wizard__steps {
    flex: 0 0 auto;
    min-width: 0;
  }

  .srt-wizard__section {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 0 12px;
  }

  .srt-wizard__section-info {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
  }

  .srt-wizard__section-title {
    color: var(--sp-color-text-primary);
    font-size: var(--sp-font-size-body-3);
    font-weight: var(--sp-font-weight-600);
  }

  .srt-wizard__section-meta {
    color: var(--sp-color-text-secondary);
    font-size: var(--sp-font-size-caption);
  }

  .srt-wizard__summary {
    margin-bottom: 12px;
    padding: 8px 12px;
    border: 1px solid var(--sp-danger-3);
    border-radius: var(--sp-border-radius-medium);
    color: var(--sp-danger-7);
    background: var(--sp-danger-1);
    font-size: 13px;
    line-height: 20px;
  }

  .srt-step {
    min-width: 0;
    min-height: 0;
  }

  .srt-code-field {
    display: flex;
    align-items: stretch;
    overflow: hidden;
    border: 1px solid var(--sp-color-border);
    border-radius: var(--sp-border-radius-medium);
  }

  .srt-code-field__prefix {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    padding: 0 10px;
    border-right: 1px solid var(--sp-color-border);
    background: var(--sp-color-fill-subtle);
    color: var(--sp-color-text-tertiary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    white-space: nowrap;
  }

  .srt-code-field__input {
    flex: 1 1 auto;
    min-width: 0;
  }

  .srt-code-field__input :deep(.ant-input) {
    border: none;
    box-shadow: none;
  }

  .srt-switch-confirm {
    margin: 0;
    color: var(--sp-color-text-secondary);
    font-size: 13px;
    line-height: 22px;
  }

  .srt-type-field :deep(.ant-form-item-control) {
    margin-top: 4px;
  }

  .srt-scope {
    margin-bottom: 16px;
  }

  .srt-scope__row {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 8px;
  }

  .srt-scope__label {
    flex: 0 0 auto;
    color: var(--sp-color-text-secondary);
    font-size: 13px;
  }

  .srt-scope__hint {
    margin: 0;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .srt-type-switch {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;
    padding: 10px 12px;
    border-radius: var(--sp-border-radius-medium);
    background: var(--sp-color-fill-subtle);
  }

  .srt-type-switch__label {
    color: var(--sp-color-text-secondary);
    font-size: 13px;
  }

  .srt-panel {
    display: flex;
    flex-direction: column;
    min-width: 0;
    margin-bottom: 12px;
  }

  .srt-panel__head {
    display: flex;
    align-items: baseline;
    gap: 10px;
    margin-bottom: 8px;
  }

  .srt-panel__title {
    color: var(--sp-color-text-primary);
    font-size: 13px;
    font-weight: 600;
    line-height: 20px;
  }

  .srt-panel__hint {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .srt-panel__code {
    margin: 0;
    min-height: 220px;
    max-height: calc(100vh - 420px);
    overflow: auto;
    padding: 10px 12px;
    border: 1px solid var(--sp-color-border-weak);
    border-radius: var(--sp-border-radius-medium);
    background: var(--sp-color-fill-subtle);
    color: var(--sp-color-text-secondary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    line-height: 20px;
    white-space: pre;
  }

  .srt-dependent-tip {
    margin-bottom: 12px;
  }

  .srt-panel__empty {
    margin: 0;
    padding: 10px 12px;
    border-radius: var(--sp-border-radius-medium);
    background: var(--sp-color-fill-subtle);
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .srt-panel__summary {
    margin: 0 0 12px;
    padding: 12px 14px;
    border-radius: var(--sp-border-radius-medium);
    background: var(--sp-color-fill-subtle);
    color: var(--sp-color-text-primary);
    font-size: 13px;
    line-height: 22px;
  }

  .srt-panel__meta {
    display: grid;
    gap: 8px;
    margin: 0;
  }

  .srt-panel__meta-item {
    min-width: 0;
  }

  .srt-panel__meta-label {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .srt-panel__meta-value {
    margin: 2px 0 0;
    color: var(--sp-color-text-primary);
    font-size: 13px;
    line-height: 20px;
  }

  .srt-panel__meta-value--mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
  }

  .srt-wizard-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
  }

  .srt-wizard-footer__meta {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }
</style>
