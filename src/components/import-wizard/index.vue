<template>
  <SpAModal
    v-model:open="modalVisible"
    :width="modalWidth"
    :title="title"
    :closable="!importing"
    :mask="{ closable: !importing }"
    :keyboard="!importing"
  >
    <SpASpin :spinning="importing" description="正在导入，请勿关闭弹窗" class="import-wizard__spin">
      <ol class="import-wizard-steps" aria-label="导入进度">
        <li
          v-for="(stepLabel, index) in STEP_LABELS"
          :key="stepLabel"
          class="import-wizard-steps__item"
          :class="{ 'is-done': isStepDone(index + 1), 'is-active': isStepActive(index + 1) }"
        >
          <i class="import-wizard-steps__dot" aria-hidden="true">{{ isStepDone(index + 1) ? '✓' : index + 1 }}</i>
          <b class="import-wizard-steps__label">{{ stepLabel }}</b>
        </li>
      </ol>

      <!-- 第 1 步：选择模式（默认「更新覆盖」；「全量覆盖」给出 warning；额外字段经 extra-params 插槽注入） -->
      <fieldset v-if="currentStep === 1" class="import-wizard__section">
        <legend class="import-wizard__section-title">导入方式</legend>
        <div class="import-wizard-modes">
          <label
            v-for="option in modeOptions"
            :key="option.value"
            class="import-wizard-mode"
            :class="{ 'is-active': importMode === option.value }"
          >
            <input v-model="importMode" class="import-wizard-mode__input" type="radio" :name="modeGroupName" :value="option.value" />
            <span class="import-wizard-mode__indicator" aria-hidden="true"></span>
            <span class="import-wizard-mode__copy">
              <strong>{{ option.label }}</strong>
              <small>{{ option.description }}</small>
            </span>
          </label>
        </div>
        <SpAlert v-if="activeModeWarning" class="import-wizard__alert" type="warning" show-icon :title="activeModeWarning" />
        <div v-if="$slots['extra-params']" class="import-wizard__extra">
          <slot name="extra-params" />
        </div>
      </fieldset>

      <!-- 第 2 步：上传文件（拖拽或点击选择单个 JSON 文件） -->
      <div v-else-if="currentStep === 2" class="import-wizard__section">
        <div
          class="import-wizard-drop"
          :class="{ 'is-dragover': dropActive }"
          role="button"
          tabindex="0"
          aria-label="选择导入文件"
          @click="openFilePicker"
          @keydown.enter.prevent="openFilePicker"
          @keydown.space.prevent="openFilePicker"
          @dragover.prevent="dropActive = true"
          @dragleave.prevent="dropActive = false"
          @drop.prevent="onFileDrop"
        >
          <input ref="fileInputRef" class="import-wizard-drop__input" type="file" :accept="accept" @change="onFileInputChange" />
          <template v-if="selectedFile">
            <b class="import-wizard-drop__name">{{ selectedFile.name }}</b>
            <small class="import-wizard-drop__meta">
              {{ formatFileSize(selectedFile.size) }}
              <template v-if="previewTotal !== null"> · 约 {{ previewTotal }} 条记录</template>
              <template v-else> · 未识别记录数，下一步校验</template>
            </small>
            <a class="import-wizard-drop__reselect" @click.stop.prevent="openFilePicker">重新选择</a>
          </template>
          <template v-else>
            <span class="import-wizard-drop__icon" aria-hidden="true">⇪</span>
            <b class="import-wizard-drop__title">点击或拖拽文件到此处</b>
            <small class="import-wizard-drop__hint">支持单个 {{ accept }} 文件</small>
          </template>
        </div>
      </div>

      <!-- 第 3 步：校验数据（后端无独立校验端点：此处为前端解析 + 结构校验，校验通过前绝不调用 import） -->
      <div v-else-if="currentStep === 3" class="import-wizard__section">
        <div v-if="validating" class="import-wizard-waiting">正在解析文件并校验记录结构...</div>
        <template v-else-if="validation">
          <header class="import-wizard-stats">
            <b class="import-wizard-stats__title">校验结果</b>
            <span class="import-wizard-stats__tag" :class="validation.passed ? 'is-ok' : 'is-error'">
              {{ validation.passed ? `${validation.stats.total} 可导入` : '校验未通过' }}
              <template v-if="confirmableCount > 0"> · {{ confirmableCount }} 需确认</template>
            </span>
          </header>
          <div class="import-wizard-stat-row">
            <span
              >记录总数 <b>{{ validation.stats.total }}</b></span
            >
            <span v-if="validation.stats.insert !== undefined"
              >新增 <b>{{ validation.stats.insert }}</b></span
            >
            <span v-if="validation.stats.update !== undefined"
              >更新 <b>{{ validation.stats.update }}</b></span
            >
            <span v-if="validation.stats.skip !== undefined"
              >跳过 <b>{{ validation.stats.skip }}</b></span
            >
          </div>
          <ul v-if="validation.issues.length > 0" class="import-wizard-issues">
            <li
              v-for="(issue, issueIndex) in validation.issues"
              :key="issueIndex"
              class="import-wizard-issues__item"
              :class="`is-${issue.level}`"
            >
              <span class="import-wizard-issues__message">{{ issue.message }}</span>
              <b v-if="issue.count > 0" class="import-wizard-issues__count">×{{ issue.count }}</b>
            </li>
          </ul>
          <div class="import-wizard__inline-actions">
            <a class="import-wizard__link" @click.prevent="downloadValidationReport">下载校验报告</a>
          </div>
          <p class="import-wizard__note">
            确认导入后提交文件执行{{ entityLabel }}导入；后端无独立校验端点，本步骤为前端解析与结构校验，实际结果以导入接口返回为准。
          </p>
        </template>
      </div>

      <!-- 第 4 步：执行导入与结果（全部成功 / 部分成功 / 失败，失败可下载错误明细） -->
      <div v-else class="import-wizard__section">
        <div v-if="!outcome" class="import-wizard-waiting">正在提交导入请求...</div>
        <template v-else>
          <SpAlert
            v-if="outcome.kind === 'all'"
            type="success"
            show-icon
            :title="outcome.inserted !== undefined ? `导入成功，共 ${outcome.inserted} 条` : '导入成功'"
          />
          <SpAlert
            v-else-if="outcome.kind === 'partial'"
            type="warning"
            show-icon
            :title="`部分成功：成功 ${outcome.inserted ?? 0} 条，失败 ${outcome.failed ?? 0} 条`"
          />
          <SpAlert v-else type="error" show-icon title="导入失败" />
          <div class="import-wizard-stat-row import-wizard-stat-row--result">
            <span
              >导入模式 <b>{{ activeModeLabel }}</b></span
            >
            <span
              >文件 <b>{{ selectedFile?.name ?? '-' }}</b></span
            >
            <span v-if="outcome.kind === 'all' && outcome.inserted !== undefined"
              >导入条数 <b>{{ outcome.inserted }}</b></span
            >
          </div>
          <div v-if="outcome.kind !== 'all'" class="import-wizard__inline-actions">
            <a class="import-wizard__link" @click.prevent="downloadErrorReport">下载错误明细</a>
          </div>
          <p v-if="outcome.message" class="import-wizard__note">{{ outcome.message }}</p>
        </template>
      </div>
    </SpASpin>

    <template #footer>
      <div class="import-wizard-foot">
        <span class="import-wizard-foot__hint">{{ footerHint }}</span>
        <div class="import-wizard-foot__buttons">
          <SpAButton v-if="showCancelButton" :disabled="importing" @click="handleCancel">取消</SpAButton>
          <SpAButton v-if="canGoPrev" :disabled="importing" @click="goPrev">上一步</SpAButton>
          <SpAButton v-if="canGoNext" color="primary" variant="solid" :disabled="!nextEnabled || importing" @click="goNext"
            >下一步</SpAButton
          >
          <SpAButton
            v-if="showConfirmButton"
            color="primary"
            variant="solid"
            :disabled="!confirmEnabled || importing"
            @click="confirmImport"
            >确认导入</SpAButton
          >
          <SpAButton v-if="outcome" color="primary" variant="solid" @click="handleCancel">完成</SpAButton>
        </div>
      </div>
    </template>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { computed, ref, useId, watch } from 'vue';
  import { httpClient } from '@sparkzxl/ui-components';
  import { message } from 'antdv-next';

  /**
   * ImportWizard 共享批量导入向导。
   *
   * 按设计稿「批量导入生命周期 Pattern」实现五阶段流程：
   * 选择模式 → 上传文件 → 校验数据 → 确认导入 → 结果与错误报告。
   * 后端无独立校验端点：校验阶段为前端解析 + 结构校验（注入 validateFn 可替换），校验通过前绝不调用 import。
   * 提交契约：multipart FormData（file + importMode + extraParams），成功时 httpClient 已解包业务 result。
   */
  defineOptions({ name: 'ImportWizard' });

  interface ImportModeOption {
    /** 提交给后端的 importMode 取值 */
    value: string;
    label: string;
    description: string;
    /** 选中该模式时展示的 warning 文案 */
    warning?: string;
  }

  interface ImportValidateContext {
    file: File;
    text: string;
  }

  interface ImportValidateIssue {
    message: string;
    count: number;
    level: 'error' | 'warning';
  }

  interface ImportValidateStats {
    total: number;
    insert?: number;
    update?: number;
    skip?: number;
  }

  interface ImportValidateOutcome {
    passed: boolean;
    stats: ImportValidateStats;
    issues: ImportValidateIssue[];
  }

  interface ImportOutcome {
    kind: 'all' | 'partial' | 'fail';
    inserted?: number;
    failed?: number;
    errors?: unknown[];
    message?: string;
  }

  const props = withDefaults(
    defineProps<{
      visible: boolean;
      /** 弹窗标题 */
      title?: string;
      /** 实体名称（如「接口」「任务」「应用」），用于模式文案与下载文件名 */
      entityLabel?: string;
      /** 导入接口地址：兼容以 baseURL（如 /api）开头的完整路径，内部会按 httpClient 约定剥掉前缀 */
      action: string;
      /** 允许的文件扩展名 */
      accept?: string;
      /** 追加到 FormData 的额外参数（如应用的 generateAppId） */
      extraParams?: Record<string, unknown>;
      /** 覆盖默认的两档导入模式 */
      modes?: ImportModeOption[];
      /** 注入校验实现；缺省为前端 JSON 解析 + 顶层结构 + 记录数组判断 */
      validateFn?: (ctx: ImportValidateContext) => Promise<ImportValidateOutcome>;
    }>(),
    {
      title: '批量导入',
      entityLabel: '配置',
      accept: '.json',
      extraParams: () => ({}),
      modes: undefined,
      validateFn: undefined,
    },
  );

  const emit = defineEmits<{
    'update:visible': [value: boolean];
    'success': [result: unknown];
    'error': [error: unknown];
  }>();

  const STEP_LABELS = ['选择模式', '上传文件', '校验数据', '执行导入'] as const;
  const DEFAULT_MODES: ImportModeOption[] = [
    { value: 'UPDATE_COVER', label: '更新覆盖', description: '按唯一键更新，新增不存在的记录' },
    { value: 'FULL_COVER', label: '全量覆盖', description: '清空当前配置后导入，风险更高' },
  ];
  const UPLOAD_TIMEOUT = 120000;

  const modalWidth = 'min(760px, 92vw)';
  const modeGroupName = `import-wizard-mode-${useId()}`;

  // 向导内部自治状态：对外仅 v-model:visible 控制开关
  const currentStep = ref(1);
  const importMode = ref('UPDATE_COVER');
  const selectedFile = ref<File | null>(null);
  const fileText = ref('');
  const previewTotal = ref<number | null>(null);
  const dropActive = ref(false);
  const validating = ref(false);
  const validation = ref<ImportValidateOutcome | null>(null);
  const importing = ref(false);
  const outcome = ref<ImportOutcome | null>(null);
  const fileInputRef = ref<HTMLInputElement | null>(null);

  const modeOptions = computed<ImportModeOption[]>(() => {
    const options = props.modes && props.modes.length > 0 ? props.modes : DEFAULT_MODES;
    // 注入 entityLabel，让「全量覆盖」的默认 warning 跟随实体变化
    return options.map((option) => ({
      ...option,
      warning:
        option.warning ??
        (option.value === 'FULL_COVER'
          ? `全量覆盖会清空当前租户中未出现在导入文件里的${props.entityLabel}配置，操作不可恢复；建议先导出备份，并确认文件与租户范围。`
          : option.warning),
    }));
  });

  const activeModeOption = computed(() => modeOptions.value.find((option) => option.value === importMode.value));
  const activeModeLabel = computed(() => activeModeOption.value?.label ?? importMode.value);
  const activeModeWarning = computed(() => activeModeOption.value?.warning ?? '');

  const modalVisible = computed({
    get: () => props.visible,
    set: (value: boolean) => emit('update:visible', value),
  });

  const importFinished = computed(() => outcome.value !== null);

  const isStepDone = (step: number): boolean => importFinished.value || step < currentStep.value;
  const isStepActive = (step: number): boolean => !importFinished.value && step === currentStep.value;

  const canGoPrev = computed(() => !importing.value && !importFinished.value && currentStep.value > 1);
  const canGoNext = computed(() => !importing.value && !importFinished.value && (currentStep.value === 1 || currentStep.value === 2));
  const nextEnabled = computed(() => currentStep.value === 1 || (currentStep.value === 2 && selectedFile.value !== null));
  const showConfirmButton = computed(() => currentStep.value === 3 && !importing.value);
  const confirmEnabled = computed(() => validation.value?.passed === true);
  const showCancelButton = computed(() => !importFinished.value);

  const confirmableCount = computed(() =>
    (validation.value?.issues ?? []).filter((issue) => issue.level === 'warning').reduce((sum, issue) => sum + issue.count, 0),
  );

  const footerHint = computed(() => {
    if (importing.value) return '正在导入，请勿关闭弹窗';
    if (outcome.value) {
      if (outcome.value.kind === 'all') return '导入完成，可关闭弹窗';
      if (outcome.value.kind === 'partial') return '部分记录导入失败，可下载错误明细';
      return '导入失败，可下载错误明细';
    }
    if (currentStep.value === 1) return '请选择导入方式，确认覆盖范围';
    if (currentStep.value === 2) {
      return selectedFile.value
        ? `已选择 ${selectedFile.value.name}（${formatFileSize(selectedFile.value.size)}），可继续校验`
        : '请选择单个 JSON 文件后继续';
    }
    if (validating.value) return '正在校验文件...';
    if (validation.value?.passed) return '校验完成，可继续导入';
    if (validation.value) return '校验未通过，请返回修改后重新上传';
    return '';
  });

  // ---------- 文件选择与解析 ----------

  const openFilePicker = () => {
    if (!fileInputRef.value) return;
    // 允许重复选择同一文件：先清空 value
    fileInputRef.value.value = '';
    fileInputRef.value.click();
  };

  const onFileInputChange = (event: Event) => {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) void handleFileSelected(file);
  };

  const onFileDrop = (event: DragEvent) => {
    dropActive.value = false;
    const file = event.dataTransfer?.files?.[0];
    if (file) void handleFileSelected(file);
  };

  const isFileAccepted = (file: File): boolean => {
    const extensions = props.accept
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter((item) => item.startsWith('.'));
    if (extensions.length === 0) return true;
    return extensions.some((extension) => file.name.toLowerCase().endsWith(extension));
  };

  const handleFileSelected = async (file: File) => {
    if (!isFileAccepted(file)) {
      message.error(`仅支持 ${props.accept} 格式文件`);
      return;
    }
    try {
      const text = await file.text();
      selectedFile.value = file;
      fileText.value = text;
      previewTotal.value = tryCountRecords(text);
    } catch {
      message.error('文件读取失败，请重新选择');
    }
  };

  /** 顶层结构探测：顶层数组或包含 records 数组的对象 */
  const extractRecords = (parsed: unknown): unknown[] | null => {
    if (Array.isArray(parsed)) return parsed;
    if (parsed !== null && typeof parsed === 'object') {
      const records = (parsed as Record<string, unknown>).records;
      if (Array.isArray(records)) return records;
    }
    return null;
  };

  const tryCountRecords = (text: string): number | null => {
    try {
      const records = extractRecords(JSON.parse(text));
      return records === null ? null : records.length;
    } catch {
      return null;
    }
  };

  // ---------- 校验 ----------

  const runValidation = async () => {
    if (!selectedFile.value) return;
    validating.value = true;
    validation.value = null;
    try {
      const ctx: ImportValidateContext = { file: selectedFile.value, text: fileText.value };
      validation.value = props.validateFn ? await props.validateFn(ctx) : await defaultValidate(ctx);
    } catch (error) {
      validation.value = {
        passed: false,
        stats: { total: 0 },
        issues: [
          {
            message: `校验执行失败：${error instanceof Error ? error.message : String(error)}`,
            count: 0,
            level: 'error',
          },
        ],
      };
    } finally {
      validating.value = false;
    }
  };

  /**
   * 默认校验实现（后端无独立校验端点）：JSON.parse + 顶层结构 + 记录数组判断，
   * 仅保证结构可解析；逐条业务校验由导入接口执行。
   */
  const defaultValidate = async (ctx: ImportValidateContext): Promise<ImportValidateOutcome> => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(ctx.text);
    } catch {
      return {
        passed: false,
        stats: { total: 0 },
        issues: [{ message: '文件内容不是合法 JSON，无法解析', count: 1, level: 'error' }],
      };
    }
    const records = extractRecords(parsed);
    if (records === null) {
      return {
        passed: false,
        stats: { total: 0 },
        issues: [{ message: '未识别到记录数组：需要顶层数组，或包含 records 数组的对象', count: 1, level: 'error' }],
      };
    }
    const issues: ImportValidateIssue[] = [];
    if (records.length === 0) {
      issues.push({ message: '文件中没有可导入的记录', count: 0, level: 'warning' });
    }
    return { passed: true, stats: { total: records.length }, issues };
  };

  // ---------- 下载报告（JSON blob） ----------

  const downloadJsonFile = (fileName: string, payload: unknown) => {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const reportBase = () => ({
    entity: props.entityLabel,
    importMode: importMode.value,
    file: selectedFile.value ? { name: selectedFile.value.name, size: selectedFile.value.size } : null,
    generatedAt: new Date().toISOString(),
  });

  const downloadValidationReport = () => {
    if (!validation.value) return;
    downloadJsonFile(`${props.entityLabel}-导入校验报告-${Date.now()}.json`, {
      ...reportBase(),
      passed: validation.value.passed,
      stats: validation.value.stats,
      issues: validation.value.issues,
      note: '前端结构校验报告；后端无独立校验端点，实际校验以导入接口结果为准。',
    });
  };

  const downloadErrorReport = () => {
    if (!outcome.value) return;
    downloadJsonFile(`${props.entityLabel}-导入错误明细-${Date.now()}.json`, {
      ...reportBase(),
      outcome: { kind: outcome.value.kind, inserted: outcome.value.inserted ?? null, failed: outcome.value.failed ?? null },
      errors: outcome.value.errors ?? [],
      note:
        outcome.value.errors && outcome.value.errors.length > 0
          ? '导入错误明细。'
          : '后端本次未返回逐条错误明细，仅返回结果状态；详情请查看服务端日志或联系管理员。',
    });
  };

  // ---------- 提交导入 ----------

  /** 兼容以 baseURL（如 /api）开头的 action：httpClient 自带 baseURL，需剥掉前缀 */
  const resolveActionUrl = (action: string): string => {
    const base = (import.meta.env.VITE_APP_BASE_API as string | undefined) ?? '/api';
    if (base && base !== '/' && (action === base || action.startsWith(`${base}/`))) {
      return action.slice(base.length) || '/';
    }
    return action;
  };

  const toCount = (value: unknown): number | null => {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
    return null;
  };

  /**
   * 归一化导入结果为三态。后端契约：接口/任务返回 Boolean，应用返回 Integer 导入条数；
   * 对象形态（successCount/failedCount + errors）为部分成功的扩展约定，便于后续后端演进。
   */
  const normalizeImportResult = (result: unknown): ImportOutcome => {
    const fallbackInserted = validation.value?.stats.total;
    if (typeof result === 'boolean') {
      return result ? { kind: 'all', inserted: fallbackInserted } : { kind: 'fail' };
    }
    if (typeof result === 'number') {
      return result > 0 ? { kind: 'all', inserted: result } : { kind: 'fail' };
    }
    if (result !== null && typeof result === 'object') {
      const record = result as Record<string, unknown>;
      const inserted = toCount(record.successCount ?? record.inserted ?? record.importedCount);
      const failed = toCount(record.failedCount ?? record.failed ?? record.failureCount);
      const errors = Array.isArray(record.errors) ? record.errors : Array.isArray(record.errorDetails) ? record.errorDetails : [];
      if (failed !== null && failed > 0) {
        return inserted !== null && inserted > 0 ? { kind: 'partial', inserted, failed, errors } : { kind: 'fail', failed, errors };
      }
      return { kind: 'all', inserted: inserted ?? fallbackInserted, errors };
    }
    // 信封成功但无 result 体：按全部成功处理
    return { kind: 'all', inserted: fallbackInserted };
  };

  const buildFormData = (): FormData => {
    const formData = new FormData();
    formData.append('file', selectedFile.value as File);
    formData.append('importMode', importMode.value);
    Object.entries(props.extraParams ?? {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, value instanceof Blob ? value : String(value));
      }
    });
    return formData;
  };

  const confirmImport = async () => {
    if (importing.value || !selectedFile.value || validation.value?.passed !== true) return;
    importing.value = true;
    outcome.value = null;
    try {
      const result = await httpClient.upload<unknown>({
        url: resolveActionUrl(props.action),
        data: buildFormData(),
        timeout: UPLOAD_TIMEOUT,
      });
      const normalized = normalizeImportResult(result);
      outcome.value = normalized;
      if (normalized.kind === 'fail') {
        emit('error', new Error('导入失败：后端返回未导入任何记录'));
      } else {
        emit('success', result);
      }
    } catch (error) {
      outcome.value = {
        kind: 'fail',
        message: error instanceof Error ? error.message : '导入请求失败，请稍后重试',
      };
      emit('error', error);
    } finally {
      importing.value = false;
    }
  };

  // ---------- 步骤流转与重置 ----------

  const goNext = () => {
    if (!nextEnabled.value || importing.value) return;
    if (currentStep.value === 2) {
      currentStep.value = 3;
      void runValidation();
      return;
    }
    currentStep.value = Math.min(currentStep.value + 1, 4);
  };

  const goPrev = () => {
    if (!canGoPrev.value) return;
    currentStep.value -= 1;
    validation.value = null;
  };

  const handleCancel = () => {
    if (importing.value) return;
    emit('update:visible', false);
  };

  const resetWizard = () => {
    currentStep.value = 1;
    importMode.value = modeOptions.value[0]?.value ?? 'UPDATE_COVER';
    selectedFile.value = null;
    fileText.value = '';
    previewTotal.value = null;
    dropActive.value = false;
    validating.value = false;
    validation.value = null;
    importing.value = false;
    outcome.value = null;
  };

  // 每次打开都进入全新向导（与原 SpImportModal「关闭即重置」的使用方式对齐）
  watch(
    () => props.visible,
    (visible) => {
      if (visible) resetWizard();
    },
  );

  const formatFileSize = (size: number): string => {
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  };
</script>

<style lang="less" scoped>
  .import-wizard__spin {
    display: block;
    width: 100%;
  }

  /* 步骤条：四段，完成态勾号、当前态数字（设计稿 u-import-steps） */
  .import-wizard-steps {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 4px;
    margin: 0 0 16px;
    padding: 0;
    list-style: none;
  }

  .import-wizard-steps__item {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 8px;
    border-radius: var(--sp-border-radius-base);
    background: var(--sp-color-fill-subtle);
  }

  .import-wizard-steps__dot {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: 18px;
    height: 18px;
    color: var(--sp-color-text-tertiary);
    font-size: 11px;
    font-style: normal;
    line-height: 1;
    border: 1px solid var(--sp-color-border-default);
    border-radius: 50%;
  }

  .import-wizard-steps__label {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .import-wizard-steps__item.is-active {
    background: rgb(var(--sp-primary-rgb-1));

    .import-wizard-steps__dot {
      color: var(--sp-color-text-inverse);
      background: rgb(var(--sp-primary-rgb-6));
      border-color: rgb(var(--sp-primary-rgb-6));
    }

    .import-wizard-steps__label {
      color: var(--sp-color-text-primary);
      font-weight: 600;
    }
  }

  .import-wizard-steps__item.is-done {
    .import-wizard-steps__dot {
      color: var(--sp-color-text-success);
      border-color: var(--sp-color-text-success);
    }

    .import-wizard-steps__label {
      color: var(--sp-color-text-secondary);
    }
  }

  .import-wizard__section {
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  .import-wizard__section-title {
    margin-bottom: 8px;
    padding: 0;
    color: var(--sp-color-text-primary);
    font-size: 13px;
    font-weight: 500;
    line-height: 20px;
  }

  /* 模式卡片：radio 卡片式两选项（对齐 import-mode-field 语义） */
  .import-wizard-modes {
    display: grid;
    gap: 8px;
  }

  .import-wizard-mode {
    position: relative;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 2px 8px;
    box-sizing: border-box;
    min-height: 58px;
    padding: 9px 10px;
    border: 1px solid var(--sp-color-border-default);
    border-radius: var(--sp-border-radius-base);
    background: var(--sp-color-surface-container);
    cursor: pointer;
    transition:
      border-color 0.2s,
      background-color 0.2s;
  }

  .import-wizard-mode:hover {
    border-color: rgb(var(--sp-primary-rgb-6));
  }

  .import-wizard-mode.is-active {
    border-color: rgb(var(--sp-primary-rgb-6));
    background: rgb(var(--sp-primary-rgb-1));
  }

  .import-wizard-mode:has(.import-wizard-mode__input:focus-visible) {
    outline: 2px solid rgba(var(--sp-primary-rgb-6), 0.35);
    outline-offset: 2px;
  }

  .import-wizard-mode__input {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    opacity: 0;
    pointer-events: none;
  }

  .import-wizard-mode__indicator {
    grid-row: 1 / 3;
    box-sizing: border-box;
    width: 16px;
    height: 16px;
    margin-top: 2px;
    border: 1px solid var(--sp-color-border-default);
    border-radius: 50%;
    background: var(--sp-color-surface-container);
  }

  .import-wizard-mode.is-active .import-wizard-mode__indicator {
    border: 5px solid rgb(var(--sp-primary-rgb-6));
  }

  .import-wizard-mode__copy {
    display: grid;
    min-width: 0;
    gap: 2px;
  }

  .import-wizard-mode__copy strong {
    color: var(--sp-color-text-primary);
    font-size: 13px;
    font-weight: 600;
    line-height: 20px;
  }

  .import-wizard-mode__copy small {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .import-wizard__alert {
    margin-top: 10px;
  }

  .import-wizard__extra {
    margin-top: 12px;
  }

  /* 上传区：拖拽或点击选择 */
  .import-wizard-drop {
    position: relative;
    display: grid;
    justify-items: center;
    gap: 6px;
    box-sizing: border-box;
    min-height: 140px;
    padding: 20px 16px;
    border: 1px dashed var(--sp-color-border-strong);
    border-radius: var(--sp-border-radius-base);
    background: var(--sp-color-fill-subtle);
    text-align: center;
    cursor: pointer;
    transition: border-color 0.2s;
  }

  .import-wizard-drop:hover,
  .import-wizard-drop.is-dragover {
    border-color: rgb(var(--sp-primary-rgb-6));
    background: rgb(var(--sp-primary-rgb-1));
  }

  .import-wizard-drop__input {
    display: none;
  }

  .import-wizard-drop__icon {
    color: rgb(var(--sp-primary-rgb-6));
    font-size: 22px;
    line-height: 28px;
  }

  .import-wizard-drop__title {
    color: var(--sp-color-text-primary);
    font-size: 13px;
    line-height: 20px;
  }

  .import-wizard-drop__hint {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .import-wizard-drop__name {
    color: var(--sp-color-text-primary);
    font-size: 13px;
    line-height: 20px;
    word-break: break-all;
  }

  .import-wizard-drop__meta {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .import-wizard-drop__reselect {
    color: var(--sp-color-text-brand);
    font-size: 12px;
    cursor: pointer;

    &:hover {
      color: var(--sp-primary-5);
    }
  }

  .import-wizard-waiting {
    padding: 28px 0;
    color: var(--sp-color-text-secondary);
    font-size: 13px;
    text-align: center;
  }

  /* 校验结果 */
  .import-wizard-stats {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 8px;
  }

  .import-wizard-stats__title {
    color: var(--sp-color-text-primary);
    font-size: 13px;
    line-height: 20px;
  }

  .import-wizard-stats__tag {
    padding: 1px 8px;
    font-size: 12px;
    line-height: 20px;
    border-radius: 999px;
  }

  .import-wizard-stats__tag.is-ok {
    color: var(--sp-color-text-success);
    background: var(--sp-color-fill-subtle);
  }

  .import-wizard-stats__tag.is-error {
    color: var(--sp-color-text-danger);
    background: var(--sp-color-fill-subtle);
  }

  .import-wizard-stat-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 18px;
    margin-bottom: 8px;
  }

  .import-wizard-stat-row span {
    color: var(--sp-color-text-secondary);
    font-size: 12px;
    line-height: 20px;
  }

  .import-wizard-stat-row b {
    margin-left: 2px;
    color: var(--sp-color-text-primary);
    font-weight: 600;
  }

  .import-wizard-issues {
    display: grid;
    gap: 4px;
    max-height: 160px;
    margin: 0 0 8px;
    padding: 8px 10px;
    overflow-y: auto;
    list-style: none;
    background: var(--sp-color-fill-subtle);
    border-radius: var(--sp-border-radius-base);
  }

  .import-wizard-issues__item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    font-size: 12px;
    line-height: 20px;
  }

  .import-wizard-issues__item.is-error {
    color: var(--sp-color-text-danger);
  }

  .import-wizard-issues__item.is-warning {
    color: var(--sp-color-text-warning);
  }

  .import-wizard-issues__message {
    min-width: 0;
  }

  .import-wizard-issues__count {
    flex: 0 0 auto;
    font-weight: 600;
  }

  .import-wizard__inline-actions {
    margin-bottom: 8px;
  }

  .import-wizard__link {
    color: var(--sp-color-text-brand);
    font-size: 12px;
    cursor: pointer;

    &:hover {
      color: var(--sp-primary-5);
    }
  }

  .import-wizard__note {
    margin: 0;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  /* footer：左侧状态说明 + 右侧按钮组 */
  .import-wizard-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .import-wizard-foot__hint {
    min-width: 0;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .import-wizard-foot__buttons {
    display: inline-flex;
    flex: 0 0 auto;
    gap: 8px;
  }
</style>
