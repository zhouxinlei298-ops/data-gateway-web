# Mapping Rule Parameter Configuration Implementation Plan

> **📌 文档定位**　类型：规划记录 · 受众：回溯决策 · 状态：历史规划（实施情况以代码为准）· 真相源：代码

> **For agentic workers:** 技能按根目录 [`AGENTS.md`](../../../../AGENTS.md) 的「技能用法约定」按需调度，无需开头标注调度技能。Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make mapping rule creation easier and safer by adding parameter presets, richer template parameter metadata, and generic field-mapping parameter rendering.

**Architecture:** Keep `sys_mapping_rule` as the source of rule templates. The rule management modal owns rule authoring and validation, while the task field mapping modal consumes `templateParams` generically instead of hard-coding parameter names such as `roundingMode` and `numberType`.

**Tech Stack:** Vue 3 `<script setup>`, TypeScript, Arco Design Vue, existing `QueryForm`/`PTable`, existing `mapping-rule` API.

---

## File Structure

- Modify: `src/views/system-management/mapping-rule-management/utils.ts`
  - Extend `TemplateParam` with optional `placeholder`, `options`, and `defaultValue`.
  - Add built-in `TEMPLATE_PARAMS_TEMPLATES` presets keyed by `ruleCode`.
  - Add `validateTemplateParamsList` for row-level parameter metadata validation.
- Modify: `src/views/system-management/mapping-rule-management/module/TemplateParamsEditor.vue`
  - Add columns for placeholder, default value, and option JSON.
  - Keep table editing structured, but allow option arrays as compact JSON for `SELECT` parameters.
- Modify: `src/views/system-management/mapping-rule-management/module/MappingRuleEditModal.vue`
  - Add “插入参数模板” action.
  - Auto-suggest config/template presets based on `ruleCode` and `ruleType`.
  - Validate template parameter metadata before save.
- Modify: `src/views/task-management/task-list/module/FieldMappingEditModal.vue`
  - Render template parameters through generic helpers.
  - Use `TemplateParam.options` for `SELECT`.
  - Use `TemplateParam.placeholder` and `TemplateParam.defaultValue` when initializing and rendering.
- Test/Verify:
  - `npx eslint src/views/system-management/mapping-rule-management/utils.ts src/views/system-management/mapping-rule-management/module/TemplateParamsEditor.vue src/views/system-management/mapping-rule-management/module/MappingRuleEditModal.vue src/views/task-management/task-list/module/FieldMappingEditModal.vue --fix`
  - `npm run build`

---

### Task 1: Extend Template Parameter Metadata

**Files:**
- Modify: `src/views/system-management/mapping-rule-management/utils.ts`

- [ ] **Step 1: Extend interfaces**

In `utils.ts`, replace the current `TemplateParam` interface with:

```ts
export interface TemplateParamOption {
  label: string;
  value: string;
}

export interface TemplateParam {
  name: string;
  label: string;
  type: 'SOURCE_FIELD_PATHS' | 'SOURCE_FIELD_PATH' | 'TEXT' | 'NUMBER' | 'SELECT' | 'TEXT_ARRAY' | 'EXPRESSION';
  required?: boolean;
  defaultStrategy?: string;
  placeholder?: string;
  defaultValue?: string | number | string[];
  options?: TemplateParamOption[];
}
```

- [ ] **Step 2: Add built-in template parameter presets**

Add this below `RULE_CONFIG_TEMPLATES`:

```ts
export const TEMPLATE_PARAMS_TEMPLATES: Record<string, TemplateParam[]> = {
  DEFAULT_STATIC_VALUE: [{ name: 'value', label: '默认值', type: 'TEXT', required: true, placeholder: '请输入默认值' }],
  CONDITION_SOURCE_EQ_VALUE: [
    {
      name: 'sourceFieldPath',
      label: '条件源字段',
      type: 'SOURCE_FIELD_PATH',
      required: true,
      defaultStrategy: 'CURRENT_SOURCE_FIELD',
      placeholder: '请选择条件源字段',
    },
    { name: 'rightValue', label: '比较值', type: 'TEXT', required: true, placeholder: '请输入比较值' },
  ],
  COMPOSE_SEPARATOR_VALUE: [
    { name: 'sourceFieldPaths', label: '合成源字段', type: 'SOURCE_FIELD_PATHS', required: true, placeholder: '请选择合成源字段' },
    { name: 'separator', label: '分隔符', type: 'TEXT', required: true, placeholder: '例如 .、-、/、空格' },
  ],
  TYPE_DATE_FORMAT_VALUE: [
    { name: 'sourcePattern', label: '源日期格式', type: 'TEXT', required: true, placeholder: '例如 yyyyMMdd' },
    { name: 'targetPattern', label: '目标日期格式', type: 'TEXT', required: true, placeholder: '例如 yyyy-MM-dd' },
  ],
  TYPE_DECIMAL_SCALE_VALUE: [
    { name: 'scale', label: '小数位数', type: 'NUMBER', required: true, placeholder: '请输入小数位数' },
    {
      name: 'roundingMode',
      label: '舍入模式',
      type: 'SELECT',
      required: true,
      options: [
        { label: '四舍五入', value: 'HALF_UP' },
        { label: '直接截断', value: 'DOWN' },
        { label: '向上进位', value: 'UP' },
      ],
    },
  ],
  TYPE_BOOLEAN_NORMALIZE_VALUE: [
    { name: 'trueValues', label: '真值集合', type: 'TEXT_ARRAY', required: true, placeholder: '输入后回车添加，例如 true、Y、1' },
    { name: 'falseValues', label: '假值集合', type: 'TEXT_ARRAY', required: true, placeholder: '输入后回车添加，例如 false、N、0' },
  ],
  TYPE_NUMBER_NORMALIZE_VALUE: [
    {
      name: 'numberType',
      label: '数字类型',
      type: 'SELECT',
      required: true,
      options: [
        { label: '整数', value: 'INTEGER' },
        { label: '长整数', value: 'LONG' },
        { label: '小数', value: 'DECIMAL' },
      ],
    },
  ],
};
```

- [ ] **Step 3: Add template parameter validation**

Add:

```ts
export function validateTemplateParamsList(params: TemplateParam[]) {
  const names = new Set<string>();

  for (const param of params) {
    if (!param.name) {
      return '模板参数存在未填写的参数名';
    }
    if (!param.label) {
      return `模板参数 ${param.name} 未填写标签`;
    }
    if (!param.type) {
      return `模板参数 ${param.name} 未选择类型`;
    }
    if (names.has(param.name)) {
      return `模板参数 ${param.name} 重复`;
    }
    names.add(param.name);

    if (param.type === 'SELECT' && (!param.options || param.options.length === 0)) {
      return `下拉参数 ${param.name} 必须配置选项`;
    }
  }

  return '';
}
```

- [ ] **Step 4: Wire validation into payload validation**

Inside `validateRulePayload`, replace:

```ts
parseTemplateParams(payload.templateParams);
```

with:

```ts
const templateParams = parseTemplateParams(payload.templateParams);
const templateParamsError = validateTemplateParamsList(templateParams);
if (templateParamsError) {
  return templateParamsError;
}
```

- [ ] **Step 5: Verify**

Run:

```bash
npx eslint src/views/system-management/mapping-rule-management/utils.ts --fix
```

Expected: exit code 0.

---

### Task 2: Upgrade Template Parameters Editor

**Files:**
- Modify: `src/views/system-management/mapping-rule-management/module/TemplateParamsEditor.vue`

- [ ] **Step 1: Add table columns**

After the “必填” column, add:

```vue
<a-table-column title="占位提示" data-index="placeholder" :width="180">
  <template #cell="{ record, rowIndex }">
    <a-input :model-value="record.placeholder" @update:model-value="updateParam(rowIndex, 'placeholder', $event)" />
  </template>
</a-table-column>
<a-table-column title="默认值" data-index="defaultValue" :width="160">
  <template #cell="{ record, rowIndex }">
    <a-input :model-value="formatDefaultValue(record.defaultValue)" @update:model-value="updateDefaultValue(rowIndex, $event)" />
  </template>
</a-table-column>
<a-table-column title="选项 JSON" data-index="options" :width="260">
  <template #cell="{ record, rowIndex }">
    <a-textarea
      :model-value="formatOptions(record.options)"
      :disabled="record.type !== 'SELECT'"
      :auto-size="{ minRows: 1, maxRows: 3 }"
      placeholder='[{"label":"四舍五入","value":"HALF_UP"}]'
      @update:model-value="updateOptions(rowIndex, $event)"
    />
  </template>
</a-table-column>
```

- [ ] **Step 2: Add helper functions**

Inside `<script setup>`, add:

```ts
function formatDefaultValue(value: TemplateParam['defaultValue']) {
  if (Array.isArray(value)) {
    return value.join(',');
  }
  return value === undefined || value === null ? '' : String(value);
}

function updateDefaultValue(index: number, value: string) {
  updateParam(index, 'defaultValue', value);
}

function formatOptions(options: TemplateParam['options']) {
  if (!options || options.length === 0) {
    return '';
  }
  return JSON.stringify(options);
}

function updateOptions(index: number, value: string) {
  if (!value) {
    updateParam(index, 'options', []);
    return;
  }

  try {
    const parsed = JSON.parse(value);
    updateParam(index, 'options', Array.isArray(parsed) ? parsed : []);
  } catch {
    updateParam(index, 'options', []);
  }
}
```

- [ ] **Step 3: Initialize new rows with explicit fields**

Change `addParam()` to include:

```ts
{
  name: '',
  label: '',
  type: 'TEXT',
  required: false,
  defaultStrategy: '',
  placeholder: '',
  defaultValue: '',
  options: [],
}
```

- [ ] **Step 4: Verify**

Run:

```bash
npx eslint src/views/system-management/mapping-rule-management/module/TemplateParamsEditor.vue --fix
```

Expected: exit code 0.

---

### Task 3: Add Parameter Template Insertion In Rule Modal

**Files:**
- Modify: `src/views/system-management/mapping-rule-management/module/MappingRuleEditModal.vue`

- [ ] **Step 1: Import presets**

Change the utils import to include `TEMPLATE_PARAMS_TEMPLATES`:

```ts
import {
  formatJson,
  parseTemplateParams,
  RULE_CONFIG_TEMPLATES,
  RULE_TYPE_OPTIONS,
  TEMPLATE_PARAMS_TEMPLATES,
  TemplateParam,
  validateRulePayload,
} from '../utils';
```

- [ ] **Step 2: Add button next to template parameter editor**

Change:

```vue
<a-form-item label="模板参数">
  <TemplateParamsEditor v-model="templateParamsList" />
</a-form-item>
```

to:

```vue
<a-form-item label="模板参数">
  <template #extra>
    <a-button size="mini" type="text" @click="insertTemplateParams">插入参数模板</a-button>
  </template>
  <TemplateParamsEditor v-model="templateParamsList" />
</a-form-item>
```

- [ ] **Step 3: Add insertion function**

Add below `insertRuleConfigTemplate()`:

```ts
function insertTemplateParams() {
  const preset = TEMPLATE_PARAMS_TEMPLATES[formModel.ruleCode];
  if (!preset) {
    Message.warning('当前规则编码没有内置参数模板');
    return;
  }
  templateParamsList.value = preset.map((item) => ({ ...item, options: item.options ? [...item.options] : [] }));
}
```

- [ ] **Step 4: Auto-fill empty rule config and params when rule code changes**

Add this function:

```ts
function handleRuleCodeBlur() {
  if (!formModel.ruleConfig) {
    insertRuleConfigTemplate();
  }
  if (templateParamsList.value.length === 0 && TEMPLATE_PARAMS_TEMPLATES[formModel.ruleCode]) {
    insertTemplateParams();
  }
}
```

Update the rule code input:

```vue
<a-input v-model="formModel.ruleCode" placeholder="请输入规则编码" @blur="handleRuleCodeBlur" />
```

- [ ] **Step 5: Verify**

Run:

```bash
npx eslint src/views/system-management/mapping-rule-management/module/MappingRuleEditModal.vue --fix
```

Expected: exit code 0.

---

### Task 4: Render Template Parameters Generically In Field Mapping Modal

**Files:**
- Modify: `src/views/task-management/task-list/module/FieldMappingEditModal.vue`

- [ ] **Step 1: Add helper for generic select options**

Inside `<script setup>`, add:

```ts
function getTemplateParamPlaceholder(param: TemplateParam) {
  return param.placeholder || `请输入${param.label}`;
}

function getTemplateParamOptions(param: TemplateParam) {
  return param.options || [];
}
```

- [ ] **Step 2: Initialize default values when selecting type conversion rule**

Replace `handleTypeConversionRuleChange()` with:

```ts
function handleTypeConversionRuleChange() {
  formModel.typeConversionParams = {};
  typeConversionTemplateParams.value.forEach((param) => {
    if (param.defaultValue !== undefined) {
      formModel.typeConversionParams[param.name] = param.defaultValue;
    }
  });
}
```

- [ ] **Step 3: Replace hard-coded type conversion parameter rendering**

In the `typeConversionTemplateParams` loop, replace the special `roundingMode` and `numberType` branches with a generic `SELECT` branch:

```vue
<a-select
  v-else-if="param.type === 'SELECT'"
  v-model="formModel.typeConversionParams[param.name]"
  allow-clear
  :placeholder="getTemplateParamPlaceholder(param)"
>
  <a-option v-for="item in getTemplateParamOptions(param)" :key="item.value" :value="item.value">
    {{ item.label }}
  </a-option>
</a-select>
```

Keep existing branches for:

```vue
<a-input-number v-if="param.type === 'NUMBER'" v-model="formModel.typeConversionParams[param.name]" />
<a-select v-else-if="param.type === 'TEXT_ARRAY'" ... />
<a-input v-else ... />
```

- [ ] **Step 4: Apply placeholder to text and array inputs**

For `TEXT_ARRAY`, add:

```vue
:placeholder="getTemplateParamPlaceholder(param)"
```

For fallback `a-input`, add:

```vue
:placeholder="getTemplateParamPlaceholder(param)"
```

- [ ] **Step 5: Verify**

Run:

```bash
npx eslint src/views/task-management/task-list/module/FieldMappingEditModal.vue --fix
```

Expected: exit code 0.

---

### Task 5: End-To-End Verification

**Files:**
- Verify all files modified above.

- [ ] **Step 1: Run targeted lint**

Run:

```bash
npx eslint src/views/system-management/mapping-rule-management/utils.ts src/views/system-management/mapping-rule-management/module/TemplateParamsEditor.vue src/views/system-management/mapping-rule-management/module/MappingRuleEditModal.vue src/views/task-management/task-list/module/FieldMappingEditModal.vue --fix
```

Expected: exit code 0.

- [ ] **Step 2: Run build**

Run:

```bash
npm run build
```

Expected: `vue-tsc` passes and Vite prints `✓ built`.

- [ ] **Step 3: Manual check mapping rule creation**

Open:

```text
http://localhost:5175/system/mapping-rule-management
```

Create a rule:

```text
规则编码: TYPE_DECIMAL_SCALE_VALUE
规则名称: 小数精度转换
规则类型: 类型转换
状态: 启用
```

Click:

```text
插入模板
插入参数模板
```

Expected:

```text
规则配置 JSON contains scale and roundingMode placeholders.
模板参数 table contains scale and roundingMode.
roundingMode options JSON contains HALF_UP, DOWN, UP.
```

- [ ] **Step 4: Manual check field mapping consumption**

Open:

```text
http://localhost:5175/task/task-list
```

Edit a task field mapping and choose the new type conversion rule.

Expected:

```text
小数位数 renders as number input.
舍入模式 renders as select using templateParams.options.
Saving produces transformExpr.typeConversionRule.scale and transformExpr.typeConversionRule.roundingMode.
```

- [ ] **Step 5: Check git diff**

Run:

```bash
git diff --check
git status --short
```

Expected:

```text
No whitespace errors.
Only intended files are modified; unrelated .idea/ remains untracked.
```

---

## Self-Review Notes

- Spec coverage:
  - Rule parameter metadata is extended.
  - Rule creation can insert common parameter presets.
  - Field mapping no longer depends on hard-coded `roundingMode` and `numberType` names.
  - SELECT options are rule-driven through `templateParams.options`.
- Placeholder scan:
  - No TBD/TODO placeholders.
  - Commands and expected results are explicit.
- Type consistency:
  - `TemplateParam.options` is consumed by the field mapping modal and edited by the parameter editor.
  - `TEMPLATE_PARAMS_TEMPLATES` uses the same `TemplateParam` type.
