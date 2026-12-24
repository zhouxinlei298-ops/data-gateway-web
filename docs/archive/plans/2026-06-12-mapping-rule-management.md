# Mapping Rule Management Implementation Plan

> **📌 文档定位**　类型：规划记录 · 受众：回溯决策 · 状态：历史规划（实施情况以代码为准）· 真相源：代码

> **For agentic workers:** 技能按根目录 [`AGENTS.md`](../../../../AGENTS.md) 的「技能用法约定」按需调度，无需开头标注调度技能。Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a system-management page for maintaining `sys_mapping_rule` records used by field mapping compose, type conversion, default, and condition rules.

**Architecture:** Add a typed `mapping-rule` API wrapper, a system-management route, a pageconfig-driven list page, and custom modal components for JSON-heavy editing. The list follows existing `PTable`/`QueryForm` patterns, while `MappingRuleEditModal.vue` owns strict JSON validation and delegates `templateParams` editing to a focused `TemplateParamsEditor.vue`.

**Tech Stack:** Vue 3, Composition API, TypeScript, Arco Design Vue, `@sparkzxl/ui-components`, Vite.

---

## File Structure

- Create: `src/api/mapping-rule.ts`
  - Wrap `/admin/mapping-rule/page`, `/list`, `/getById`, `/save`, `/update`, `/delete`.
  - Export rule types and payload interfaces for reuse.
- Create: `src/pageconfig/mapping-rule.json`
  - Query form and table config for the management list.
- Create: `src/views/system-management/mapping-rule-management/index.vue`
  - Page shell with query form, table, pagination, and edit/delete event handling.
- Create: `src/views/system-management/mapping-rule-management/module/MappingRuleEditModal.vue`
  - Custom edit modal with JSON validation and template insertion helpers.
- Create: `src/views/system-management/mapping-rule-management/module/TemplateParamsEditor.vue`
  - Table-style editor for `templateParams` array JSON.
- Create: `src/views/system-management/mapping-rule-management/utils.ts`
  - Rule type options, template param type options, JSON helpers, built-in rule constants.
- Modify: `src/router/modules/system-management.ts`
  - Add route `/system/mapping-rule-management`.
- Optional Modify: locale/menu files if the project requires visible menu labels outside route `meta.locale`.

---

## Task 1: Add Mapping Rule API

**Files:**
- Create: `src/api/mapping-rule.ts`

- [ ] **Step 1: Add typed API wrapper**

```ts
/**
 * 映射通用规则 api接口
 */
import { requestSecure } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

export type MappingRuleType = 'DEFAULT' | 'CONDITION' | 'COMPOSE' | 'TYPE_CONVERSION';

export interface MappingRuleQuery {
  id?: number | string;
  ruleCode?: string;
  ruleName?: string;
  ruleType?: MappingRuleType;
  status?: boolean;
}

export interface MappingRulePayload {
  id?: number | string;
  ruleCode: string;
  ruleName: string;
  ruleType: MappingRuleType;
  ruleConfig: string;
  templateParams?: string;
  status: boolean;
}

export interface MappingRuleVO extends MappingRulePayload {
  id: number | string;
  createdBy?: string;
  createdAt?: string;
  updatedBy?: string;
  updatedAt?: string;
}

const api = {
  page: '/admin/mapping-rule/page',
  list: '/admin/mapping-rule/list',
  getById: '/admin/mapping-rule/getById',
  save: '/admin/mapping-rule/save',
  update: '/admin/mapping-rule/update',
  delete: '/admin/mapping-rule/delete',
};

export function page(pageParam: PageParam, queryParam: MappingRuleQuery) {
  return requestSecure.post<PageRecord<MappingRuleVO>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function list(param: MappingRuleQuery) {
  return requestSecure.post<MappingRuleVO[]>({ url: api.list, data: param });
}

export function getById(param: { id: number | string }) {
  return requestSecure.get<MappingRuleVO>({ url: api.getById, params: param });
}

export function save(param: MappingRulePayload) {
  return requestSecure.post<boolean>({ url: api.save, data: param });
}

export function update(param: MappingRulePayload) {
  return requestSecure.post<boolean>({ url: api.update, data: param });
}

export function deleteById(param: { id: number | string }) {
  return requestSecure.delete<boolean>({ url: api.delete, params: param });
}
```

- [ ] **Step 2: Verify API file type-checks**

Run:

```bash
npx eslint src/api/mapping-rule.ts --fix
```

Expected: no ESLint errors.

---

## Task 2: Add Page Config

**Files:**
- Create: `src/pageconfig/mapping-rule.json`

- [ ] **Step 1: Add query form and table config**

```json
{
  "queryForm": {
    "ref": "queryForm",
    "fieldList": [
      {
        "fieldCode": "ruleCode",
        "fieldName": "规则编码",
        "description": "请输入规则编码",
        "fieldType": "text"
      },
      {
        "fieldCode": "ruleName",
        "fieldName": "规则名称",
        "description": "请输入规则名称",
        "fieldType": "text"
      },
      {
        "fieldCode": "ruleType",
        "fieldName": "规则类型",
        "description": "请选择规则类型",
        "fieldType": "select",
        "optionList": [
          { "label": "默认值", "value": "DEFAULT" },
          { "label": "条件映射", "value": "CONDITION" },
          { "label": "字段合成", "value": "COMPOSE" },
          { "label": "类型转换", "value": "TYPE_CONVERSION" }
        ]
      },
      {
        "fieldCode": "status",
        "fieldName": "状态",
        "description": "请选择状态",
        "fieldType": "select",
        "optionList": [
          { "label": "启用", "value": true },
          { "label": "禁用", "value": false }
        ]
      }
    ],
    "buttonList": [
      {
        "type": "primary",
        "eventType": "query",
        "method": "search",
        "label": "查询",
        "icon": "search"
      },
      {
        "type": "primary",
        "eventType": "save",
        "method": "add",
        "icon": "plus",
        "label": "新建"
      }
    ]
  },
  "tableConfig": {
    "ref": "tableForm",
    "refreshMethod": "search",
    "fieldList": [
      {
        "fieldCode": "ruleCode",
        "fieldName": "规则编码",
        "fieldType": "text",
        "width": 190,
        "tooltip": true
      },
      {
        "fieldCode": "ruleName",
        "fieldName": "规则名称",
        "fieldType": "text",
        "width": 180
      },
      {
        "fieldCode": "ruleTypeName",
        "fieldName": "规则类型",
        "fieldType": "text",
        "width": 120,
        "align": "center"
      },
      {
        "fieldCode": "statusName",
        "fieldName": "状态",
        "fieldType": "text",
        "width": 90,
        "align": "center"
      },
      {
        "fieldCode": "updatedAt",
        "fieldName": "更新时间",
        "fieldType": "text",
        "width": 180
      },
      {
        "fieldCode": "operation",
        "fieldName": "操作",
        "align": "center",
        "fieldType": "operation",
        "width": 150,
        "fixed": "right",
        "buttonList": [
          {
            "type": "normal",
            "eventType": "update",
            "method": "edit",
            "label": "编辑"
          },
          {
            "type": "danger",
            "eventType": "delete",
            "method": "delete",
            "label": "删除"
          }
        ]
      }
    ],
    "buttonList": [],
    "pagination": {
      "total": "total",
      "range": [10, 20, 30, 50]
    }
  }
}
```

- [ ] **Step 2: Validate JSON**

Run:

```bash
node -e "JSON.parse(require('fs').readFileSync('src/pageconfig/mapping-rule.json','utf8')); console.log('ok')"
```

Expected: prints `ok`.

---

## Task 3: Add Rule Utilities

**Files:**
- Create: `src/views/system-management/mapping-rule-management/utils.ts`

- [ ] **Step 1: Add constants and JSON helpers**

```ts
import { MappingRulePayload, MappingRuleType } from '@/api/mapping-rule';

export interface TemplateParam {
  name: string;
  label: string;
  type: 'SOURCE_FIELD_PATHS' | 'SOURCE_FIELD_PATH' | 'TEXT' | 'NUMBER' | 'SELECT' | 'TEXT_ARRAY' | 'EXPRESSION';
  required?: boolean;
  defaultStrategy?: string;
}

export const RULE_TYPE_OPTIONS: Array<{ label: string; value: MappingRuleType }> = [
  { label: '默认值', value: 'DEFAULT' },
  { label: '条件映射', value: 'CONDITION' },
  { label: '字段合成', value: 'COMPOSE' },
  { label: '类型转换', value: 'TYPE_CONVERSION' },
];

export const TEMPLATE_PARAM_TYPE_OPTIONS = [
  { label: '源字段路径多选', value: 'SOURCE_FIELD_PATHS' },
  { label: '源字段路径单选', value: 'SOURCE_FIELD_PATH' },
  { label: '文本', value: 'TEXT' },
  { label: '数字', value: 'NUMBER' },
  { label: '下拉', value: 'SELECT' },
  { label: '文本数组', value: 'TEXT_ARRAY' },
  { label: '表达式', value: 'EXPRESSION' },
];

export const DEFAULT_STRATEGY_OPTIONS = [
  { label: '无', value: '' },
  { label: '当前源字段', value: 'CURRENT_SOURCE_FIELD' },
];

export const BUILTIN_RULE_CODES = [
  'DEFAULT_STATIC_VALUE',
  'DEFAULT_CONFIG_VALUE',
  'DEFAULT_EXPRESSION_VALUE',
  'CONDITION_SOURCE_EQ_VALUE',
  'CONDITION_SOURCE_NOT_EMPTY',
  'COMPOSE_SEPARATOR_VALUE',
  'TYPE_DATE_FORMAT_VALUE',
  'TYPE_DECIMAL_SCALE_VALUE',
  'TYPE_BOOLEAN_NORMALIZE_VALUE',
  'TYPE_NUMBER_NORMALIZE_VALUE',
];

export const RULE_CONFIG_TEMPLATES: Record<MappingRuleType, string> = {
  DEFAULT: '{"type":"STATIC","value":"${value}"}',
  CONDITION: '{"leftPath":"${sourceFieldPath}","operator":"EQ","rightValue":"${rightValue}"}',
  COMPOSE: '{"type":"TEMPLATE","sourceFieldPaths":["${sourceFieldPaths}"],"separator":"${separator}"}',
  TYPE_CONVERSION: '{"type":"DATE_FORMAT","sourcePattern":"${sourcePattern}","targetPattern":"${targetPattern}"}',
};

export function getRuleTypeName(ruleType?: string) {
  return RULE_TYPE_OPTIONS.find((item) => item.value === ruleType)?.label || '';
}

export function getStatusName(status?: boolean) {
  return status ? '启用' : '禁用';
}

export function parseJsonStrict(value: string, fieldName: string) {
  try {
    return JSON.parse(value);
  } catch {
    throw new Error(`${fieldName} 不是合法 JSON`);
  }
}

export function formatJson(value?: string) {
  if (!value) {
    return '';
  }
  return JSON.stringify(JSON.parse(value), null, 2);
}

export function parseTemplateParams(value?: string): TemplateParam[] {
  if (!value) {
    return [];
  }
  const parsed = parseJsonStrict(value, '模板参数');
  if (!Array.isArray(parsed)) {
    throw new Error('模板参数必须是数组 JSON');
  }
  return parsed as TemplateParam[];
}

export function validateRulePayload(payload: MappingRulePayload) {
  if (!payload.ruleCode) {
    return '请输入规则编码';
  }
  if (!payload.ruleName) {
    return '请输入规则名称';
  }
  if (!payload.ruleType) {
    return '请选择规则类型';
  }
  if (!payload.ruleConfig) {
    return '请输入规则配置';
  }

  parseJsonStrict(payload.ruleConfig, '规则配置');
  parseTemplateParams(payload.templateParams);

  return '';
}
```

- [ ] **Step 2: Run lint**

Run:

```bash
npx eslint src/views/system-management/mapping-rule-management/utils.ts --fix
```

Expected: no ESLint errors.

---

## Task 4: Add Template Params Editor

**Files:**
- Create: `src/views/system-management/mapping-rule-management/module/TemplateParamsEditor.vue`

- [ ] **Step 1: Add editor component**

```vue
<template>
  <div class="template-params-editor">
    <a-space class="template-params-editor__toolbar">
      <a-button type="primary" size="mini" @click="addParam">新增参数</a-button>
    </a-space>
    <a-table :data="modelValue" :pagination="false" size="small" row-key="name">
      <template #columns>
        <a-table-column title="参数名" data-index="name" :width="160">
          <template #cell="{ record, rowIndex }">
            <a-input :model-value="record.name" @update:model-value="updateParam(rowIndex, 'name', $event)" />
          </template>
        </a-table-column>
        <a-table-column title="标签" data-index="label" :width="160">
          <template #cell="{ record, rowIndex }">
            <a-input :model-value="record.label" @update:model-value="updateParam(rowIndex, 'label', $event)" />
          </template>
        </a-table-column>
        <a-table-column title="类型" data-index="type" :width="180">
          <template #cell="{ record, rowIndex }">
            <a-select :model-value="record.type" @update:model-value="updateParam(rowIndex, 'type', $event)">
              <a-option v-for="item in TEMPLATE_PARAM_TYPE_OPTIONS" :key="item.value" :value="item.value">
                {{ item.label }}
              </a-option>
            </a-select>
          </template>
        </a-table-column>
        <a-table-column title="必填" data-index="required" :width="90" align="center">
          <template #cell="{ record, rowIndex }">
            <a-switch :model-value="record.required" @update:model-value="updateParam(rowIndex, 'required', $event)" />
          </template>
        </a-table-column>
        <a-table-column title="默认策略" data-index="defaultStrategy" :width="160">
          <template #cell="{ record, rowIndex }">
            <a-select
              :model-value="record.defaultStrategy || ''"
              allow-clear
              @update:model-value="updateParam(rowIndex, 'defaultStrategy', $event)"
            >
              <a-option v-for="item in DEFAULT_STRATEGY_OPTIONS" :key="item.value" :value="item.value">
                {{ item.label }}
              </a-option>
            </a-select>
          </template>
        </a-table-column>
        <a-table-column title="操作" :width="90" align="center">
          <template #cell="{ rowIndex }">
            <a-button type="text" status="danger" size="mini" @click="removeParam(rowIndex)">删除</a-button>
          </template>
        </a-table-column>
      </template>
    </a-table>
  </div>
</template>

<script setup lang="ts">
  import { DEFAULT_STRATEGY_OPTIONS, TEMPLATE_PARAM_TYPE_OPTIONS, TemplateParam } from '../utils';

  const props = defineProps<{
    modelValue: TemplateParam[];
  }>();

  const emit = defineEmits<{
    (event: 'update:modelValue', value: TemplateParam[]): void;
  }>();

  function updateParam(index: number, key: keyof TemplateParam, value: unknown) {
    const next = props.modelValue.map((item, currentIndex) => {
      if (currentIndex !== index) {
        return item;
      }
      return {
        ...item,
        [key]: value,
      };
    });
    emit('update:modelValue', next);
  }

  function addParam() {
    emit('update:modelValue', [
      ...props.modelValue,
      {
        name: '',
        label: '',
        type: 'TEXT',
        required: false,
        defaultStrategy: '',
      },
    ]);
  }

  function removeParam(index: number) {
    emit(
      'update:modelValue',
      props.modelValue.filter((_, currentIndex) => currentIndex !== index),
    );
  }
</script>

<style scoped lang="less">
  .template-params-editor {
    width: 100%;
  }

  .template-params-editor__toolbar {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 8px;
  }
</style>
```

- [ ] **Step 2: Run lint**

Run:

```bash
npx eslint src/views/system-management/mapping-rule-management/module/TemplateParamsEditor.vue --fix
```

Expected: no ESLint errors.

---

## Task 5: Add Mapping Rule Edit Modal

**Files:**
- Create: `src/views/system-management/mapping-rule-management/module/MappingRuleEditModal.vue`

- [ ] **Step 1: Add modal component**

```vue
<template>
  <a-modal
    :visible="visible"
    width="980px"
    title-align="start"
    :title="title"
    ok-text="确定"
    cancel-text="关闭"
    unmount-on-close
    @ok="handleOk"
    @cancel="emit('update:visible', false)"
  >
    <a-form :model="formModel" layout="vertical">
      <a-row :gutter="16">
        <a-col :span="12">
          <a-form-item field="ruleCode" label="规则编码" required>
            <a-input v-model="formModel.ruleCode" placeholder="请输入规则编码" />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item field="ruleName" label="规则名称" required>
            <a-input v-model="formModel.ruleName" placeholder="请输入规则名称" />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item field="ruleType" label="规则类型" required>
            <a-select v-model="formModel.ruleType" placeholder="请选择规则类型" @change="handleRuleTypeChange">
              <a-option v-for="item in RULE_TYPE_OPTIONS" :key="item.value" :value="item.value">
                {{ item.label }}
              </a-option>
            </a-select>
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item field="status" label="状态" required>
            <a-switch v-model="formModel.status" type="round" />
          </a-form-item>
        </a-col>
        <a-col :span="24">
          <a-form-item field="ruleConfig" label="规则配置 JSON" required>
            <template #extra>
              <a-button size="mini" type="text" @click="insertRuleConfigTemplate">插入模板</a-button>
              <a-button size="mini" type="text" @click="formatRuleConfig">格式化</a-button>
            </template>
            <a-textarea
              v-model="formModel.ruleConfig"
              :auto-size="{ minRows: 5, maxRows: 8 }"
              placeholder="请输入合法 JSON"
            />
          </a-form-item>
        </a-col>
        <a-col :span="24">
          <a-form-item label="模板参数">
            <TemplateParamsEditor v-model="templateParamsList" />
          </a-form-item>
        </a-col>
      </a-row>
    </a-form>
  </a-modal>
</template>

<script setup lang="ts">
  import { Message } from '@arco-design/web-vue';
  import { reactive, ref, watch } from 'vue';
  import { MappingRulePayload } from '@/api/mapping-rule';
  import {
    formatJson,
    parseTemplateParams,
    RULE_CONFIG_TEMPLATES,
    RULE_TYPE_OPTIONS,
    TemplateParam,
    validateRulePayload,
  } from '../utils';
  import TemplateParamsEditor from './TemplateParamsEditor.vue';

  const props = defineProps<{
    visible: boolean;
    title: string;
    data?: Partial<MappingRulePayload>;
  }>();

  const emit = defineEmits<{
    (event: 'update:visible', value: boolean): void;
    (event: 'save', value: MappingRulePayload): void;
  }>();

  const formModel = reactive<MappingRulePayload>({
    ruleCode: '',
    ruleName: '',
    ruleType: 'COMPOSE',
    ruleConfig: '',
    templateParams: '',
    status: true,
  });

  const templateParamsList = ref<TemplateParam[]>([]);

  function resetForm() {
    Object.assign(formModel, {
      id: props.data?.id,
      ruleCode: props.data?.ruleCode || '',
      ruleName: props.data?.ruleName || '',
      ruleType: props.data?.ruleType || 'COMPOSE',
      ruleConfig: props.data?.ruleConfig || '',
      templateParams: props.data?.templateParams || '',
      status: props.data?.status ?? true,
    });

    try {
      templateParamsList.value = parseTemplateParams(formModel.templateParams);
    } catch {
      templateParamsList.value = [];
    }
  }

  function handleRuleTypeChange() {
    if (!formModel.ruleConfig) {
      insertRuleConfigTemplate();
    }
  }

  function insertRuleConfigTemplate() {
    formModel.ruleConfig = RULE_CONFIG_TEMPLATES[formModel.ruleType];
  }

  function formatRuleConfig() {
    try {
      formModel.ruleConfig = formatJson(formModel.ruleConfig);
    } catch {
      Message.warning('规则配置不是合法 JSON');
    }
  }

  function handleOk() {
    const payload: MappingRulePayload = {
      ...formModel,
      templateParams: JSON.stringify(templateParamsList.value, null, 2),
    };

    const error = validateRulePayload(payload);
    if (error) {
      Message.warning(error);
      return;
    }

    payload.ruleConfig = formatJson(payload.ruleConfig);
    emit('save', payload);
    emit('update:visible', false);
  }

  watch(
    () => props.visible,
    (visible) => {
      if (visible) {
        resetForm();
      }
    },
  );
</script>
```

- [ ] **Step 2: Run lint**

Run:

```bash
npx eslint src/views/system-management/mapping-rule-management/module/MappingRuleEditModal.vue --fix
```

Expected: no ESLint errors.

---

## Task 6: Add Management Page

**Files:**
- Create: `src/views/system-management/mapping-rule-management/index.vue`

- [ ] **Step 1: Add list page**

```vue
<template>
  <div class="mapping-rule-page">
    <a-card :bordered="false">
      <QueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
      <PTable
        :scrollbar="true"
        :scroll="tableScroll"
        :data="tableData"
        :loading="loading"
        pagination
        :total="pageTotal"
        :config="tableConfig"
        :page-param="pageParam"
        @update:page="updatePageParam"
        @event="handleEvent"
      />
      <MappingRuleEditModal
        v-model:visible="editFormVisible"
        :title="editFormTitle"
        :data="editParam"
        @save="handleSaveRule"
      />
    </a-card>
  </div>
</template>

<script setup lang="ts">
  import { Message } from '@arco-design/web-vue';
  import { ref } from 'vue';
  import { deleteById, MappingRulePayload, MappingRuleQuery, MappingRuleVO, page, save, update } from '@/api/mapping-rule';
  import jsonConfig from '@/pageconfig/mapping-rule.json';
  import useEventHandle from '@/hooks/eventHandler';
  import useLoading from '@/hooks/loading';
  import { FormRecord, TableRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { BUILTIN_RULE_CODES, getRuleTypeName, getStatusName } from './utils';
  import MappingRuleEditModal from './module/MappingRuleEditModal.vue';

  const { loading, setLoading } = useLoading(true);
  const queryParam = ref<MappingRuleQuery>({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const pageTotal = ref(0);
  const tableData = ref<Array<MappingRuleVO & { ruleTypeName: string; statusName: string }>>([]);
  const editFormVisible = ref(false);
  const editFormTitle = ref('新建映射规则');
  const editParam = ref<Partial<MappingRulePayload>>({});

  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };
  const tableScroll = {
    y: (window.innerHeight * (100 - 58)) / 100,
  };

  function normalizeRecord(record: MappingRuleVO) {
    return {
      ...record,
      ruleTypeName: getRuleTypeName(record.ruleType),
      statusName: getStatusName(record.status),
    };
  }

  async function fetchData() {
    setLoading(true);
    const pageData = await page(pageParam.value, queryParam.value);
    setLoading(false);
    tableData.value = (pageData.records || []).map(normalizeRecord);
    pageTotal.value = Number.parseInt(`${pageData.total || 0}`, 10);
  }

  function addData() {
    editFormTitle.value = '新建映射规则';
    editParam.value = {
      ruleType: 'COMPOSE',
      status: true,
    };
    editFormVisible.value = true;
  }

  function editData(row: MappingRuleVO) {
    editFormTitle.value = '修改映射规则';
    editParam.value = { ...row };
    editFormVisible.value = true;
  }

  async function deleteData(row: MappingRuleVO) {
    if (BUILTIN_RULE_CODES.includes(row.ruleCode)) {
      Message.warning('内置规则不建议删除，请改为禁用');
      return;
    }

    const data = await deleteById({ id: row.id });
    if (data) {
      Message.success('删除成功');
      await fetchData();
    } else {
      Message.error('删除失败');
    }
  }

  async function handleSaveRule(payload: MappingRulePayload) {
    const data = payload.id ? await update(payload) : await save(payload);
    if (data) {
      Message.success('保存成功');
      editFormVisible.value = false;
      editParam.value = {};
      await fetchData();
    } else {
      Message.error('保存失败');
    }
  }

  function search() {
    pageParam.value.current = 1;
    fetchData();
  }

  function updatePageParam(value: PageParam) {
    pageParam.value = value;
    fetchData();
  }

  const handleEvent = useEventHandle({
    add: addData,
    edit: editData,
    delete: deleteData,
    search,
  });

  fetchData();
</script>

<style scoped lang="less">
  .mapping-rule-page {
    padding: 16px;
  }
</style>
```

- [ ] **Step 2: Run lint**

Run:

```bash
npx eslint src/views/system-management/mapping-rule-management/index.vue --fix
```

Expected: no ESLint errors.

---

## Task 7: Register Route

**Files:**
- Modify: `src/router/modules/system-management.ts`

- [ ] **Step 1: Add route under system management**

Add this child route after `value-mapping-management`:

```ts
{
  path: 'mapping-rule-management',
  name: 'MappingRuleManagement',
  component: () => import('@/views/system-management/mapping-rule-management/index.vue'),
  meta: {
    locale: 'menu.system_management.mapping_rule_manage',
    requiresAuth: true,
    roles: ['*'],
  },
},
```

- [ ] **Step 2: Verify route compile**

Run:

```bash
npx eslint src/router/modules/system-management.ts --fix
npm run build
```

Expected: build passes.

---

## Task 8: Wire Field Mapping Rule Loading To New API

**Files:**
- Modify: `src/views/task-management/task-list/module/FieldMappingConfig.vue`
- Modify: `src/views/task-management/task-list/module/FieldMappingEditModal.vue`
- Modify: `src/views/task-management/task-list/module/fieldMappingUtils.ts`

- [ ] **Step 1: Replace hard-coded compose rule id**

Use `list` from `src/api/mapping-rule.ts` to load `COMPOSE` and `TYPE_CONVERSION` rules:

```ts
import { list as mappingRuleList } from '@/api/mapping-rule';

const composeRules = ref<MappingRuleVO[]>([]);
const typeConversionRules = ref<MappingRuleVO[]>([]);

async function loadMappingRules() {
  const [composeList, typeConversionList] = await Promise.all([
    mappingRuleList({ ruleType: 'COMPOSE', status: true }),
    mappingRuleList({ ruleType: 'TYPE_CONVERSION', status: true }),
  ]);

  composeRules.value = Array.isArray(composeList) ? composeList : [];
  typeConversionRules.value = Array.isArray(typeConversionList) ? typeConversionList : [];
}
```

- [ ] **Step 2: Pass rules into edit modal**

```vue
<FieldMappingEditModal
  v-model:visible="editModalVisible"
  :model-value="editingRow"
  :source-fields="sourceFieldList"
  :target-fields="targetFieldList"
  :value-mapping-options="valueMappingOptions"
  :compose-rules="composeRules"
  :type-conversion-rules="typeConversionRules"
  @save="handleSaveMapping"
/>
```

- [ ] **Step 3: Render type conversion options**

In `FieldMappingEditModal.vue`, add props and state for type conversion:

```ts
import { MappingRuleVO } from '@/api/mapping-rule';
import { parseTemplateParams, TemplateParam } from '@/views/system-management/mapping-rule-management/utils';

const props = defineProps<{
  visible: boolean;
  modelValue?: FieldMappingRow | null;
  sourceFields: FieldOption[];
  targetFields: FieldOption[];
  valueMappingOptions: ValueMappingOption[];
  composeRules: MappingRuleVO[];
  typeConversionRules: MappingRuleVO[];
}>();

const formModel = reactive<FieldMappingRow & {
  typeConversionParams: Record<string, any>;
}>({
  mappingMode: 'SOURCE_VALUE',
  separator: '',
  sourceFieldPaths: [],
  typeConversionParams: {},
});

const defaultComposeRule = computed(() => props.composeRules.find((item) => item.ruleCode === 'COMPOSE_SEPARATOR_VALUE'));
const selectedComposeRule = computed(() => props.composeRules.find((item) => String(item.id) === String(formModel.composeRuleId)));
const selectedTypeConversionRule = computed(() =>
  props.typeConversionRules.find((item) => String(item.id) === String(formModel.typeConversionRuleId)),
);
const composeTemplateParams = computed(() => parseTemplateParams(selectedComposeRule.value?.templateParams));
const typeConversionTemplateParams = computed(() => parseTemplateParams(selectedTypeConversionRule.value?.templateParams));
```

When resetting the form, parse existing `transformExpr`:

```ts
function resetForm(row?: FieldMappingRow | null) {
  const config = parseTransformExpr(row?.transformExpr) as any;
  const composeRule = config.composeRule || {};
  const typeConversionRule = config.typeConversionRule || {};

  Object.assign(formModel, {
    id: row?.id,
    localId: row?.localId,
    sourceFieldId: row?.sourceFieldId,
    targetFieldId: row?.targetFieldId,
    mappingMode: row?.mappingMode || 'SOURCE_VALUE',
    staticValue: row?.staticValue,
    valueMappingId: row?.valueMappingId,
    composeRuleId: row?.composeRuleId || defaultComposeRule.value?.id,
    typeConversionRuleId: row?.typeConversionRuleId,
    transformExpr: row?.transformExpr,
    sourceFieldPaths: row?.sourceFieldPaths || composeRule.sourceFieldPaths || [],
    separator: row?.separator ?? composeRule.separator ?? '',
    typeConversionParams: typeConversionRule,
  });
}
```

Build a merged `transformExpr`:

```ts
function buildAdvancedTransformExpr() {
  const config: Record<string, unknown> = {};

  if (formModel.mappingMode === 'ADVANCED' && formModel.composeRuleId) {
    config.composeRule = {
      sourceFieldPaths: formModel.sourceFieldPaths || [],
      separator: formModel.separator || '',
    };
  }

  if (formModel.typeConversionRuleId && Object.keys(formModel.typeConversionParams || {}).length > 0) {
    config.typeConversionRule = {
      ...formModel.typeConversionParams,
    };
  }

  return Object.keys(config).length > 0 ? JSON.stringify(config) : undefined;
}
```

Render the type conversion section in the template:

```vue
<a-form-item label="类型转换规则">
  <a-select v-model="formModel.typeConversionRuleId" allow-clear allow-search placeholder="不转换">
    <a-option v-for="item in typeConversionRules" :key="item.id" :value="item.id">
      {{ item.ruleName }}
    </a-option>
  </a-select>
</a-form-item>

<template v-for="param in typeConversionTemplateParams" :key="param.name">
  <a-form-item :label="param.label">
    <a-input-number
      v-if="param.type === 'NUMBER'"
      v-model="formModel.typeConversionParams[param.name]"
    />
    <a-select
      v-else-if="param.name === 'roundingMode'"
      v-model="formModel.typeConversionParams[param.name]"
      placeholder="请选择舍入模式"
    >
      <a-option value="HALF_UP">四舍五入</a-option>
      <a-option value="DOWN">直接截断</a-option>
      <a-option value="UP">向上进位</a-option>
    </a-select>
    <a-select
      v-else-if="param.name === 'numberType'"
      v-model="formModel.typeConversionParams[param.name]"
      placeholder="请选择数字类型"
    >
      <a-option value="INTEGER">整数</a-option>
      <a-option value="LONG">长整数</a-option>
      <a-option value="DECIMAL">小数</a-option>
    </a-select>
    <a-select
      v-else-if="param.type === 'TEXT_ARRAY'"
      v-model="formModel.typeConversionParams[param.name]"
      multiple
      allow-create
      placeholder="输入后回车添加"
    />
    <a-input v-else v-model="formModel.typeConversionParams[param.name]" />
  </a-form-item>
</template>
```

In `handleOk`, set rule ids and `transformExpr` consistently:

```ts
if (payload.mappingMode === 'ADVANCED') {
  payload.composeRuleId = payload.composeRuleId || defaultComposeRule.value?.id;
}
payload.transformExpr = buildAdvancedTransformExpr();
```

- [ ] **Step 4: Verify field mapping still builds**

Run:

```bash
npm run build
```

Expected: build passes and `ADVANCED` no longer depends on hard-coded `30001`.

---

## Task 9: Manual Verification

**Files:**
- Verify: `src/views/system-management/mapping-rule-management/index.vue`
- Verify: `src/views/task-management/task-list/module/FieldMappingEditModal.vue`

- [ ] **Step 1: Start frontend**

Run:

```bash
npm run dev
```

Expected: Vite starts successfully.

- [ ] **Step 2: Verify route**

Open:

```text
http://localhost:5175/system/mapping-rule-management
```

Expected: page renders with query form and table.

- [ ] **Step 3: Verify list query**

Search with:

```json
{
  "ruleType": "COMPOSE",
  "status": true
}
```

Expected: table shows enabled compose rules such as `COMPOSE_SEPARATOR_VALUE`.

- [ ] **Step 4: Verify create validation**

Open “新建”, enter invalid JSON in `ruleConfig`:

```json
{"type":
```

Expected: front end blocks save and shows `规则配置 不是合法 JSON`.

- [ ] **Step 5: Verify template params editor**

Add parameter:

```json
{
  "name": "separator",
  "label": "分隔符",
  "type": "TEXT",
  "required": true
}
```

Expected: save payload contains `templateParams` as an array JSON string.

- [ ] **Step 6: Verify field mapping modal integration**

Open task edit -> field mapping -> advanced mode.

Expected:
- Compose rule options come from `/admin/mapping-rule/list`.
- Type conversion rule options come from `/admin/mapping-rule/list`.
- Saved advanced mapping payload can include both `composeRule` and `typeConversionRule`.

---

## Acceptance Checklist

- [ ] `/system/mapping-rule-management` route is registered and accessible.
- [ ] Mapping rule list supports search by `ruleCode`, `ruleName`, `ruleType`, and `status`.
- [ ] Table displays rule type and status using readable labels.
- [ ] Create and edit support `ruleCode`, `ruleName`, `ruleType`, `ruleConfig`, `templateParams`, and `status`.
- [ ] Invalid `ruleConfig` JSON is blocked before save.
- [ ] Invalid `templateParams` JSON shape is blocked before save.
- [ ] Template params can be edited without hand-writing array JSON.
- [ ] Built-in rule deletion is blocked or strongly protected.
- [ ] Field mapping modal loads compose/type conversion rules from `/admin/mapping-rule/list`.
- [ ] Hard-coded `COMPOSE_SEPARATOR_RULE_ID = 30001` is removed from field mapping code.
- [ ] `npm run build` passes.
- [ ] Targeted ESLint on added/modified files passes.
