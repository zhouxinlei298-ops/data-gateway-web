# Field Mapping Separator Frontend Refactor Plan

> **📌 文档定位**　类型：规划记录 · 受众：回溯决策 · 状态：历史规划（实施情况以代码为准）· 真相源：代码

> **For agentic workers:** 技能按根目录 [`AGENTS.md`](../../../../AGENTS.md) 的「技能用法约定」按需调度，无需开头标注调度技能。Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 改造字段映射前端配置，让普通映射保持兼容，同时覆盖 `2026-06-10-field-mapping-mode.sql` 引入的字段取值模式，并支持高级合成规则通过 `sourceFieldPaths + separator` 配置，由后端在保存转换任务时生成 `template` 快照。

**Architecture:** `FieldMappingConfig.vue` 负责字段映射列表和新增/编辑入口，新增 `FieldMappingEditModal.vue` 负责单条映射表单。前端只提交后端需要的字段，不在页面拼接 `${fileName}.${fileUrl}` 这类模板字符串；`separator` 只作为保存时规则参数进入 `transformExpr`。

**Tech Stack:** Vue 3、Composition API、TypeScript、Arco Design Vue、`@sparkzxl/ui-components`、Vite。

---

## Backend Contract

### Backend API Reference

前端调试时优先看以下接口。所有接口返回都经过后端 `@ResponseResult` 包装，前端项目如果已有统一响应拦截，一般拿到的是 `data` 内层对象。

#### 任务保存/详情

| 用途 | Method | Path | 说明 |
| --- | --- | --- | --- |
| 任务分页 | `POST` | `/admin/transform-task/page?current=1&size=10` | 任务列表页使用 |
| 任务列表 | `POST` | `/admin/transform-task/list` | 不分页场景 |
| 任务详情 | `GET` | `/admin/transform-task/getById?id={id}` | 回显 `requestFieldMappingList`、`responseFieldMappingList` |
| 任务新增 | `POST` | `/admin/transform-task/save` | 保存字段映射配置入口 |
| 任务更新 | `POST` | `/admin/transform-task/update` | 更新字段映射配置入口 |
| 任务删除 | `DELETE` | `/admin/transform-task/delete?id={id}` | 删除任务 |

保存/更新字段映射时，实际入口是 `TransformTaskServiceImpl.save/updateById`，不是单独调用 `FieldMappingController.save`。

#### 字段定义

| 用途 | Method | Path | 说明 |
| --- | --- | --- | --- |
| 请求字段列表 | `POST` | `/admin/api-request-field/list` | 请求映射的源/目标字段可从这里取，按当前页面已有参数传 `apiId/modelCode` 等 |
| 请求字段详情 | `GET` | `/admin/api-request-field/getById?id={id}` | 调试字段路径、字段类型 |
| 响应字段列表 | `POST` | `/admin/api-response-field/list` | 响应映射的源/目标字段可从这里取 |
| 响应字段详情 | `GET` | `/admin/api-response-field/getById?id={id}` | 调试字段路径、字段类型 |
| 模型字段过滤列表 | `POST` | `/admin/model-data/filterList` | 如果页面按模型数据过滤字段，优先复用现有调用 |
| 模型字段列表 | `POST` | `/admin/model-data/list` | 模型字段普通列表 |

字段映射页面需要优先使用字段定义里的 `fieldPath`，例如 `/organizationList/objectId`、`/files/fileName`。不要从展示名称拼路径。

#### 字段映射/数据映射

| 用途 | Method | Path | 说明 |
| --- | --- | --- | --- |
| 数据映射列表 | `POST` | `/admin/data-mapping/list` | 管理映射规则组 |
| 数据映射详情 | `GET` | `/admin/data-mapping/getById?id={id}` | 查看映射规则组 |
| 字段映射分页 | `POST` | `/admin/field-mapping/page?current=1&size=10` | 独立字段映射管理页使用 |
| 字段映射列表 | `POST` | `/admin/field-mapping/list` | 独立字段映射管理页使用 |
| 字段映射详情 | `GET` | `/admin/field-mapping/getById?id={id}` | 调试单条字段映射 |

任务编辑页的字段映射保存仍通过 `/admin/transform-task/save` 和 `/admin/transform-task/update` 完成；`/admin/field-mapping/*` 更适合查询和独立管理场景。

#### 值映射

| 用途 | Method | Path | 说明 |
| --- | --- | --- | --- |
| 值映射规则列表 | `POST` | `/admin/value-mapping/list` | `mappingMode = VALUE_MAPPING` 下选择 `valueMappingId` |
| 值映射规则详情 | `GET` | `/admin/value-mapping/getById?id={id}` | 回显规则名称、描述 |
| 值映射项列表 | `GET` | `/admin/value-mapping-item/listByValueMappingId?valueMappingId={id}` | 查看源值到目标值的明细 |

`valueMappingId` 只在 `mappingMode = VALUE_MAPPING` 时提交。其他模式必须清空，后端也会兜底清理。

#### 映射通用规则

| 用途 | Method | Path | 说明 |
| --- | --- | --- | --- |
| 通用规则列表 | `POST` | `/admin/mapping-rule/list` | 加载 `COMPOSE`、`TYPE_CONVERSION`、后续 `DEFAULT`、`CONDITION` |
| 通用规则详情 | `GET` | `/admin/mapping-rule/getById?id={id}` | 调试单条规则模板 |
| 通用规则分页 | `POST` | `/admin/mapping-rule/page?current=1&size=10` | 后续规则管理页使用 |
| 通用规则新增 | `POST` | `/admin/mapping-rule/save` | 后续规则管理页使用 |
| 通用规则更新 | `POST` | `/admin/mapping-rule/update` | 后续规则管理页使用 |
| 通用规则删除 | `DELETE` | `/admin/mapping-rule/delete?id={id}` | 后续规则管理页使用 |

常用查询：

```json
{
  "status": true,
  "ruleType": "COMPOSE"
}
```

```json
{
  "status": true,
  "ruleType": "TYPE_CONVERSION"
}
```

后续开放默认值和条件映射时，对应查询：

```json
{
  "status": true,
  "ruleType": "DEFAULT"
}
```

```json
{
  "status": true,
  "ruleType": "CONDITION"
}
```

### 0. SQL Migration Impact

前端必须同步适配 `docs/sql/2026-06-10-field-mapping-mode.sql` 的结构变化：

```sql
ALTER TABLE sys_field_mapping
    ADD COLUMN mapping_mode varchar(32) NOT NULL DEFAULT 'SOURCE_VALUE' COMMENT '字段映射取值模式：SOURCE_VALUE、STATIC_VALUE、VALUE_MAPPING、ADVANCED' AFTER target_field_id,
    ADD COLUMN static_value varchar(512) NULL COMMENT '固定值映射取值' AFTER mapping_mode,
    ADD COLUMN transform_expr text NULL COMMENT '转换表达式/扩展映射规则JSON' AFTER static_value;

ALTER TABLE sys_field_mapping
    ADD COLUMN value_mapping_id bigint NULL COMMENT '值映射规则ID' AFTER static_value;

UPDATE sys_field_mapping fm
    JOIN sys_api_request_field arf ON arf.id = fm.target_field_id
SET fm.value_mapping_id = arf.value_mapping_id,
    fm.mapping_mode = 'VALUE_MAPPING'
WHERE arf.value_mapping_id IS NOT NULL;

ALTER TABLE sys_api_request_field
    DROP COLUMN value_mapping_id;
```

这段 SQL 对前端的含义：

- `mappingMode` 是字段映射行自己的配置，不再由源字段或目标字段隐含决定。
- `staticValue` 是字段映射行自己的固定值配置。
- `valueMappingId` 已从 `ApiRequestField` 迁移到 `FieldMapping`，页面不能再依赖目标字段自带值映射。
- `valueMappingId` 只有在 `mappingMode = VALUE_MAPPING` 时才生效；切换到 `SOURCE_VALUE`、`STATIC_VALUE`、`ADVANCED` 时必须清空。
- 旧数据如果没有显式配置 `mappingMode`，前端回显时按 `SOURCE_VALUE` 处理。
- 迁移 SQL 会把原目标字段上的 `value_mapping_id` 搬到历史字段映射上，并把这类历史映射标记为 `VALUE_MAPPING`，因此编辑弹框必须能回显 `VALUE_MAPPING + valueMappingId`。
- 值映射规则列表可使用后端已有接口：
  - `POST /admin/value-mapping/list`
  - `GET /admin/value-mapping-item/listByValueMappingId?valueMappingId=xxx`

### 1. 普通字段映射

页面选择源字段和目标字段后，提交给后端的数据行保持简单：

```json
{
  "sourceFieldId": 10,
  "targetFieldId": 20,
  "mappingMode": "SOURCE_VALUE"
}
```

### 2. 静态值映射

静态值就是不取源字段，只取页面配置的固定值：

```json
{
  "sourceFieldId": 10,
  "targetFieldId": 20,
  "mappingMode": "STATIC_VALUE",
  "staticValue": "固定值"
}
```

### 3. 值映射

值映射取原始源字段值后按 `valueMappingId` 关联的规则转换。第一版前端建议只提交 `valueMappingId`，不要把规则明细冗余提交到字段映射行；如果后端接口当前仍返回 `valueMapping` 明细，可仅用于页面摘要展示：

```json
{
  "sourceFieldId": 10,
  "targetFieldId": 20,
  "mappingMode": "VALUE_MAPPING",
  "valueMappingId": 10001
}
```

如果现有接口要求同时提交 `valueMapping` 明细，前端可以保留，但要确认它来自值映射规则，而不是来自 `ApiRequestField.valueMappingId`。

### 4. 高级合成映射

页面配置源字段路径集合和分隔符，提交时放入 `transformExpr`，不要由前端拼接 `template`：

```json
{
  "sourceFieldId": 10,
  "targetFieldId": 20,
  "mappingMode": "ADVANCED",
  "composeRuleId": 30001,
  "transformExpr": "{\"composeRule\":{\"sourceFieldPaths\":[\"/files/fileName\",\"/files/fileUrl\"],\"separator\":\".\"}}"
}
```

后端保存后会生成快照，运行时只消费保存好的 `template`：

```json
{
  "composeRule": {
    "type": "TEMPLATE",
    "sourceFieldPaths": ["/files/fileName", "/files/fileUrl"],
    "separator": ".",
    "template": "${fileName}.${fileUrl}"
  }
}
```

### 5. 不允许提交给后端的前端临时字段

提交 `TransformTask` 保存/更新前必须清理：

```ts
const FRONTEND_ONLY_KEYS = [
  'localId',
  'mappingModeName',
  'sourceFieldName',
  'targetFieldName',
  'composeDescription',
  'sourceFieldPaths',
  'separator',
  'ruleConfig',
  'valueMapping',
]
```

---

## Form Elements By Mapping Mode

字段映射弹框必须由 `mappingMode` 驱动表单元素展示、校验和提交字段。切换模式时，要清理上一个模式遗留的互斥字段。

| mappingMode | 页面展示元素 | 必填 | 提交字段 | 必须清理 |
| --- | --- | --- | --- | --- |
| `SOURCE_VALUE` | 源字段、目标字段、默认值、类型转换规则 | 源字段、目标字段 | `sourceFieldId`、`targetFieldId`、`mappingMode`、`defaultValue/defaultRuleId`、`typeConversionRuleId/transformExpr` | `staticValue`、`valueMappingId`、`composeRuleId` |
| `STATIC_VALUE` | 源字段、目标字段、静态值、类型转换规则 | 源字段、目标字段、静态值 | `sourceFieldId`、`targetFieldId`、`mappingMode`、`staticValue`、`typeConversionRuleId/transformExpr` | `valueMappingId`、`defaultValue/defaultRuleId`、`composeRuleId` |
| `VALUE_MAPPING` | 源字段、目标字段、值映射规则、类型转换规则 | 源字段、目标字段、值映射规则 | `sourceFieldId`、`targetFieldId`、`mappingMode`、`valueMappingId`、`typeConversionRuleId/transformExpr` | `staticValue`、`defaultValue/defaultRuleId`、`composeRuleId` |
| `ADVANCED` | 源字段、目标字段、高级规则配置、类型转换规则 | 源字段、目标字段、当前规则要求的参数 | `sourceFieldId`、`targetFieldId`、`mappingMode`、规则 ID、`transformExpr` | `staticValue`、`valueMappingId` |

第一阶段页面可以先实现：

- `SOURCE_VALUE`：源字段、目标字段。
- `STATIC_VALUE`：源字段、目标字段、静态值。
- `VALUE_MAPPING`：源字段、目标字段、值映射规则。
- `ADVANCED`：源字段、目标字段、合成源字段、分隔符。

本阶段需要同时实现“字段合成 + 类型转换”。默认值规则、条件规则可以后续再补，但类型转换已经有 `sys_mapping_rule` 模板和后端执行插件，应该作为当前弹框配置的一部分。

---

## Sys Mapping Rule Driven Advanced Form

字段合成和类型转换不要在前端硬编码 JSON，也不要让业务人员填写 `transformExpr`。页面应从 `sys_mapping_rule` 对应接口加载规则，再根据 `templateParams` 动态渲染参数表单。

### 1. 规则加载接口

后端已有通用规则接口：

```http
POST /admin/mapping-rule/list
Content-Type: application/json

{
  "status": true,
  "ruleType": "COMPOSE"
}
```

```http
POST /admin/mapping-rule/list
Content-Type: application/json

{
  "status": true,
  "ruleType": "TYPE_CONVERSION"
}
```

返回结构：

```ts
interface MappingRuleVO {
  id: number
  ruleCode: string
  ruleName: string
  ruleType: 'DEFAULT' | 'CONDITION' | 'COMPOSE' | 'TYPE_CONVERSION'
  ruleConfig: string
  templateParams?: string
  status: boolean
}
```

当前 SQL 中已初始化的页面可用规则：

| ruleType | ruleId | ruleCode | 页面用途 |
| --- | --- | --- | --- |
| `COMPOSE` | `30001` | `COMPOSE_SEPARATOR_VALUE` | 多源字段按分隔符拼接 |
| `TYPE_CONVERSION` | `40001` | `TYPE_DATE_FORMAT_VALUE` | 日期格式转换 |
| `TYPE_CONVERSION` | `40002` | `TYPE_DECIMAL_SCALE_VALUE` | 金额/小数精度 |
| `TYPE_CONVERSION` | `40003` | `TYPE_BOOLEAN_NORMALIZE_VALUE` | 布尔值标准化 |
| `TYPE_CONVERSION` | `40004` | `TYPE_NUMBER_NORMALIZE_VALUE` | 数字类型转换 |

### 2. templateParams 到页面控件的映射

`templateParams` 是页面表单元数据，前端根据 `type` 渲染控件：

| templateParams.type | 页面控件 | 示例 |
| --- | --- | --- |
| `SOURCE_FIELD_PATHS` | 源字段路径多选 | `sourceFieldPaths` |
| `SOURCE_FIELD_PATH` | 源字段路径单选 | `leftPath` |
| `TEXT` | 文本输入框 | `separator`、`sourcePattern` |
| `NUMBER` | 数字输入框 | `scale` |
| `SELECT` | 下拉框 | `roundingMode`、`numberType` |
| `TEXT_ARRAY` | 可新增/删除的文本数组 | `trueValues`、`falseValues` |
| `EXPRESSION` | 受控表达式输入框 | 暂不开放任意 SpEL |

字段合成规则 `COMPOSE_SEPARATOR_VALUE` 的 `templateParams`：

```json
[
  {
    "name": "sourceFieldPaths",
    "label": "合成源字段",
    "type": "SOURCE_FIELD_PATHS",
    "required": true
  },
  {
    "name": "separator",
    "label": "分隔符",
    "type": "TEXT",
    "required": true
  }
]
```

类型转换规则的 `templateParams`：

| ruleCode | 参数 | 控件 |
| --- | --- | --- |
| `TYPE_DATE_FORMAT_VALUE` | `sourcePattern`、`targetPattern` | 文本输入框 |
| `TYPE_DECIMAL_SCALE_VALUE` | `scale`、`roundingMode` | 数字输入框 + 舍入模式下拉 |
| `TYPE_BOOLEAN_NORMALIZE_VALUE` | `trueValues`、`falseValues` | 文本数组 |
| `TYPE_NUMBER_NORMALIZE_VALUE` | `numberType` | 数字类型下拉 |

### 3. transformExpr 生成规则

前端只生成“用户填写的模板参数”，不要生成后端运行快照。

字段合成提交：

```json
{
  "mappingMode": "ADVANCED",
  "sourceFieldId": 10,
  "targetFieldId": 20,
  "composeRuleId": 30001,
  "transformExpr": "{\"composeRule\":{\"sourceFieldPaths\":[\"/files/fileName\",\"/files/fileUrl\"],\"separator\":\".\"}}"
}
```

字段合成 + 日期转换提交：

```json
{
  "mappingMode": "ADVANCED",
  "sourceFieldId": 10,
  "targetFieldId": 20,
  "composeRuleId": 30001,
  "typeConversionRuleId": 40001,
  "transformExpr": "{\"composeRule\":{\"sourceFieldPaths\":[\"/files/fileName\",\"/files/fileUrl\"],\"separator\":\".\"},\"typeConversionRule\":{\"sourcePattern\":\"yyyyMMdd\",\"targetPattern\":\"yyyy-MM-dd\"}}"
}
```

金额精度转换提交：

```json
{
  "mappingMode": "ADVANCED",
  "sourceFieldId": 10,
  "targetFieldId": 20,
  "typeConversionRuleId": 40002,
  "transformExpr": "{\"typeConversionRule\":{\"scale\":2,\"roundingMode\":\"HALF_UP\"}}"
}
```

布尔值标准化提交：

```json
{
  "mappingMode": "ADVANCED",
  "sourceFieldId": 10,
  "targetFieldId": 20,
  "typeConversionRuleId": 40003,
  "transformExpr": "{\"typeConversionRule\":{\"trueValues\":[\"Y\",\"YES\",\"1\"],\"falseValues\":[\"N\",\"NO\",\"0\"]}}"
}
```

数字类型转换提交：

```json
{
  "mappingMode": "ADVANCED",
  "sourceFieldId": 10,
  "targetFieldId": 20,
  "typeConversionRuleId": 40004,
  "transformExpr": "{\"typeConversionRule\":{\"numberType\":\"DECIMAL\"}}"
}
```

后端保存时会把 `sys_mapping_rule.ruleConfig` 和 `transformExpr` 中的参数合并，生成最终快照。例如合成规则最终会补出：

```json
{
  "composeRule": {
    "type": "TEMPLATE",
    "sourceFieldPaths": ["/files/fileName", "/files/fileUrl"],
    "separator": ".",
    "template": "${fileName}.${fileUrl}"
  }
}
```

### 4. 页面交互建议

- `ADVANCED` 下展示两个配置区：`字段合成`、`类型转换`。
- `字段合成` 规则来源于 `ruleType = COMPOSE`。
- `类型转换` 规则来源于 `ruleType = TYPE_CONVERSION`。
- `字段合成` 第一版默认选中 `ruleCode = COMPOSE_SEPARATOR_VALUE`，但不要在页面里写死 `30001`。
- `类型转换` 允许不选择；选择后按所选规则的 `templateParams` 展示参数表单。
- `typeConversionRule` 是后置处理，可以和 `composeRule` 同时存在。
- 不允许用户直接编辑整段 `transformExpr` JSON。

---

## File Structure

### Create

- `src/views/task-management/task-list/module/FieldMappingEditModal.vue`
  - 单条字段映射新增/编辑弹框。
  - 支持 `SOURCE_VALUE`、`STATIC_VALUE`、`VALUE_MAPPING`、`ADVANCED` 四种模式。
  - `VALUE_MAPPING` 必须选择源字段、目标字段、值映射规则。
  - `ADVANCED` 支持字段合成和类型转换，并基于 `sys_mapping_rule.templateParams` 动态渲染表单。

- `src/views/task-management/task-list/module/fieldMappingUtils.ts`
  - 放置 `parseJsonSafe`、`parseTemplateParams`、`buildAdvancedTransformExpr`、`cleanFieldMappingForSubmit` 等纯函数。

### Modify

- `src/views/task-management/task-list/module/FieldMappingConfig.vue`
  - 从内联新增表单改成列表容器。
  - 提供新增、编辑、删除操作。
  - 加载 `COMPOSE`、`TYPE_CONVERSION` 映射通用规则，并传入字段映射弹框。
  - 维护映射行展示字段，例如 `mappingModeName`、`composeDescription`。

- `src/views/task-management/task-list/module/TaskEdit.vue`
  - 加载详情后规范化 `requestFieldMappingList`、`responseFieldMappingList`。
  - 提交前调用 `buildSubmitData()`，清理前端临时字段。
  - 删除逻辑改成 `localId` 优先，兼容未保存的新行。

- `src/pageconfig/field-mapping.json`
  - 表格列增加映射模式、映射配置摘要、编辑操作。

---

## Data Types

在 `FieldMappingEditModal.vue` 或同目录抽一个局部类型文件都可以。若项目没有统一类型目录，先放组件内即可。

```ts
type MappingMode = 'SOURCE_VALUE' | 'STATIC_VALUE' | 'VALUE_MAPPING' | 'ADVANCED'

interface FieldOption {
  id: number | string
  fieldName?: string
  fieldCode?: string
  fieldPath?: string
  paramPath?: string
  paramCode?: string
  label?: string
}

interface FieldMappingRow {
  id?: number | string
  localId?: string
  sourceFieldId?: number | string
  targetFieldId?: number | string
  mappingMode?: MappingMode
  staticValue?: string
  defaultValue?: string
  valueMappingId?: number | string
  valueMapping?: Record<string, string>
  conditionRuleId?: number | string
  defaultRuleId?: number | string
  composeRuleId?: number | string
  typeConversionRuleId?: number | string
  transformExpr?: string
  mappingModeName?: string
  sourceFieldName?: string
  targetFieldName?: string
  composeDescription?: string
  sourceFieldPaths?: string[]
  separator?: string
}

interface ValueMappingOption {
  id: number | string
  ruleName?: string
  mappingName?: string
  name?: string
  mappingCode?: string
  ruleCode?: string
}

type RuleType = 'DEFAULT' | 'CONDITION' | 'COMPOSE' | 'TYPE_CONVERSION'

interface MappingRuleOption {
  id: number | string
  ruleCode: string
  ruleName: string
  ruleType: RuleType
  ruleConfig: string
  templateParams?: string
  status?: boolean
}

interface TemplateParam {
  name: string
  label: string
  type: 'SOURCE_FIELD_PATHS' | 'SOURCE_FIELD_PATH' | 'TEXT' | 'NUMBER' | 'SELECT' | 'TEXT_ARRAY' | 'EXPRESSION'
  required?: boolean
  defaultStrategy?: string
}
```

---

## Helper Functions

建议在 `FieldMappingConfig.vue` 内先实现，后续如果多个组件复用再抽到 `src/views/task-management/task-list/module/fieldMappingUtils.ts`。

```ts
const MAPPING_MODE_OPTIONS = [
  { label: '普通字段', value: 'SOURCE_VALUE' },
  { label: '静态值', value: 'STATIC_VALUE' },
  { label: '值映射', value: 'VALUE_MAPPING' },
  { label: '高级规则', value: 'ADVANCED' },
]

const DEFAULT_COMPOSE_RULE_CODE = 'COMPOSE_SEPARATOR_VALUE'

function getValueMappingName(option?: ValueMappingOption) {
  return option?.ruleName || option?.mappingName || option?.name || option?.mappingCode || option?.ruleCode || ''
}

function createLocalId() {
  return `fm_${Date.now()}_${Math.random().toString(16).slice(2)}`
}

function parseTransformExpr(transformExpr?: string) {
  if (!transformExpr) {
    return {}
  }
  try {
    return JSON.parse(transformExpr)
  } catch (error) {
    return {}
  }
}

function parseJsonSafe<T>(value: string | undefined | null, fallback: T): T {
  if (!value) {
    return fallback
  }
  try {
    return JSON.parse(value) as T
  } catch (error) {
    return fallback
  }
}

function stringifyTransformExpr(config: Record<string, unknown>) {
  return JSON.stringify(config)
}

function getFieldPath(field?: FieldOption) {
  return field?.fieldPath || field?.paramPath || ''
}

function getFieldName(field?: FieldOption) {
  return field?.fieldName || field?.fieldCode || field?.paramCode || field?.label || ''
}

function getMappingModeName(mappingMode?: string) {
  return MAPPING_MODE_OPTIONS.find((item) => item.value === mappingMode)?.label || '普通字段'
}

function normalizeFieldMapping(row: FieldMappingRow, sourceFields: FieldOption[], targetFields: FieldOption[]) {
  const config = parseTransformExpr(row.transformExpr)
  const composeRule = (config as any).composeRule || {}
  const sourceField = sourceFields.find((item) => String(item.id) === String(row.sourceFieldId))
  const targetField = targetFields.find((item) => String(item.id) === String(row.targetFieldId))
  const mappingMode = row.mappingMode || 'SOURCE_VALUE'
  const sourceFieldPaths = row.sourceFieldPaths || composeRule.sourceFieldPaths || []
  const separator = row.separator ?? composeRule.separator ?? ''

  return {
    ...row,
    localId: row.localId || createLocalId(),
    mappingMode,
    mappingModeName: getMappingModeName(mappingMode),
    sourceFieldName: getFieldName(sourceField),
    targetFieldName: getFieldName(targetField),
    sourceFieldPaths,
    separator,
    composeDescription:
      mappingMode === 'ADVANCED' && sourceFieldPaths.length
        ? `${sourceFieldPaths.join(` ${separator || ''} `)}`
        : '',
  }
}

function buildComposeTransformExpr(sourceFieldPaths: string[], separator: string) {
  return stringifyTransformExpr({
    composeRule: {
      sourceFieldPaths,
      separator,
    },
  })
}

function parseTemplateParams(rule?: MappingRuleOption | null) {
  return parseJsonSafe<TemplateParam[]>(rule?.templateParams, [])
}

function buildAdvancedTransformExpr(params: {
  composeRule?: Record<string, unknown>
  typeConversionRule?: Record<string, unknown>
}) {
  const config: Record<string, unknown> = {}

  if (params.composeRule && Object.keys(params.composeRule).length > 0) {
    config.composeRule = params.composeRule
  }

  if (params.typeConversionRule && Object.keys(params.typeConversionRule).length > 0) {
    config.typeConversionRule = params.typeConversionRule
  }

  return Object.keys(config).length > 0 ? JSON.stringify(config) : undefined
}

function cleanFieldMappingForSubmit(row: FieldMappingRow) {
  const payload: FieldMappingRow = { ...row }

  for (const key of FRONTEND_ONLY_KEYS) {
    delete (payload as any)[key]
  }

  if (!payload.mappingMode) {
    payload.mappingMode = 'SOURCE_VALUE'
  }

  if (payload.mappingMode === 'SOURCE_VALUE') {
    delete payload.staticValue
    delete payload.valueMappingId
    delete payload.conditionRuleId
    delete payload.composeRuleId
    if (!payload.defaultRuleId && !payload.typeConversionRuleId) {
      delete payload.transformExpr
    }
  }

  if (payload.mappingMode === 'STATIC_VALUE') {
    delete payload.valueMappingId
    delete payload.defaultValue
    delete payload.defaultRuleId
    delete payload.conditionRuleId
    delete payload.composeRuleId
    if (!payload.typeConversionRuleId) {
      delete payload.transformExpr
    }
  }

  if (payload.mappingMode === 'VALUE_MAPPING') {
    delete payload.staticValue
    delete payload.defaultValue
    delete payload.defaultRuleId
    delete payload.conditionRuleId
    delete payload.composeRuleId
    if (!payload.typeConversionRuleId) {
      delete payload.transformExpr
    }
  }

  if (payload.mappingMode === 'ADVANCED') {
    delete payload.staticValue
    delete payload.valueMappingId
  }

  return payload
}
```

---

## Task 0: Add Mapping Rule Loading

**Files:**
- Modify or Create: 前端项目现有 API 文件，优先查找 `src/api/**/mapping*.ts`
- Modify: `src/views/task-management/task-list/module/FieldMappingConfig.vue`

- [ ] **Step 1: 增加映射通用规则列表接口**

```ts
export type RuleType = 'DEFAULT' | 'CONDITION' | 'COMPOSE' | 'TYPE_CONVERSION'

export interface MappingRuleQuery {
  ruleType?: RuleType
  status?: boolean
}

export interface MappingRuleVO {
  id: number
  ruleCode: string
  ruleName: string
  ruleType: RuleType
  ruleConfig: string
  templateParams?: string
  status: boolean
}

export function listMappingRule(data: MappingRuleQuery) {
  return request.post<MappingRuleVO[]>('/admin/mapping-rule/list', data)
}
```

如果项目的请求封装不是 `request.post<T>`，按现有 API 写法调整，但接口路径保持 `/admin/mapping-rule/list`。

- [ ] **Step 2: 在 FieldMappingConfig.vue 加载合成和类型转换规则**

```ts
import { listMappingRule } from '@/api/实际路径'
import type { MappingRuleOption } from './fieldMappingUtils'

const composeRules = ref<MappingRuleOption[]>([])
const typeConversionRules = ref<MappingRuleOption[]>([])

async function loadMappingRules() {
  const [composeList, typeConversionList] = await Promise.all([
    listMappingRule({ ruleType: 'COMPOSE', status: true }),
    listMappingRule({ ruleType: 'TYPE_CONVERSION', status: true }),
  ])

  composeRules.value = Array.isArray(composeList) ? composeList : []
  typeConversionRules.value = Array.isArray(typeConversionList) ? typeConversionList : []
}
```

- [ ] **Step 3: 初始化时加载规则**

```ts
onMounted(() => {
  loadMappingRules()
})
```

如果 `FieldMappingConfig.vue` 已经有 `onMounted`，把 `loadMappingRules()` 合并进去，不要创建重复生命周期入口。

- [ ] **Step 4: 把规则列表传给弹框**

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

---

## Task 1: Add Field Mapping Edit Modal

**Files:**
- Create: `src/views/task-management/task-list/module/FieldMappingEditModal.vue`

> 重要：下面骨架里的高级规则部分必须按 `sys_mapping_rule` 驱动方式实现。不要保留 `COMPOSE_SEPARATOR_RULE_ID = 30001` 这种写死 ID 的代码；默认合成规则应通过 `ruleCode === 'COMPOSE_SEPARATOR_VALUE'` 从 `composeRules` 中查找。

- [ ] **Step 1: 创建弹框组件骨架**

```vue
<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { Message } from '@arco-design/web-vue'

type MappingMode = 'SOURCE_VALUE' | 'STATIC_VALUE' | 'VALUE_MAPPING' | 'ADVANCED'

interface FieldOption {
  id: number | string
  fieldName?: string
  fieldCode?: string
  fieldPath?: string
  paramPath?: string
  paramCode?: string
  label?: string
}

interface FieldMappingRow {
  id?: number | string
  localId?: string
  sourceFieldId?: number | string
  targetFieldId?: number | string
  mappingMode?: MappingMode
  staticValue?: string
  valueMappingId?: number | string
  valueMapping?: Record<string, string>
  composeRuleId?: number | string
  transformExpr?: string
  sourceFieldPaths?: string[]
  separator?: string
}

interface ValueMappingOption {
  id: number | string
  ruleName?: string
  mappingName?: string
  name?: string
  ruleCode?: string
}

interface MappingRuleOption {
  id: number | string
  ruleCode: string
  ruleName: string
  ruleType: 'DEFAULT' | 'CONDITION' | 'COMPOSE' | 'TYPE_CONVERSION'
  ruleConfig: string
  templateParams?: string
  status?: boolean
}

const props = defineProps<{
  visible: boolean
  modelValue?: FieldMappingRow | null
  sourceFields: FieldOption[]
  targetFields: FieldOption[]
  valueMappingOptions: ValueMappingOption[]
  composeRules: MappingRuleOption[]
  typeConversionRules: MappingRuleOption[]
}>()

const emit = defineEmits<{
  (event: 'update:visible', value: boolean): void
  (event: 'save', value: FieldMappingRow): void
}>()

const formModel = reactive<FieldMappingRow>({
  mappingMode: 'SOURCE_VALUE',
  separator: '',
  sourceFieldPaths: [],
})

const mappingModeOptions = [
  { label: '普通字段', value: 'SOURCE_VALUE' },
  { label: '静态值', value: 'STATIC_VALUE' },
  { label: '值映射', value: 'VALUE_MAPPING' },
  { label: '高级规则', value: 'ADVANCED' },
]

const sourcePathOptions = computed(() =>
  props.sourceFields
    .map((item) => ({
      label: `${getFieldName(item)} ${getFieldPath(item)}`,
      value: getFieldPath(item),
    }))
    .filter((item) => item.value),
)

const defaultComposeRule = computed(() =>
  props.composeRules.find((item) => item.ruleCode === 'COMPOSE_SEPARATOR_VALUE'),
)

function getFieldPath(field?: FieldOption) {
  return field?.fieldPath || field?.paramPath || ''
}

function getFieldName(field?: FieldOption) {
  return field?.fieldName || field?.fieldCode || field?.paramCode || field?.label || ''
}

function getValueMappingName(option?: ValueMappingOption) {
  return option?.ruleName || option?.mappingName || option?.name || option?.ruleCode || ''
}

function parseTransformExpr(transformExpr?: string) {
  if (!transformExpr) {
    return {}
  }
  try {
    return JSON.parse(transformExpr)
  } catch (error) {
    return {}
  }
}

function resetForm(row?: FieldMappingRow | null) {
  const config = parseTransformExpr(row?.transformExpr)
  const composeRule = (config as any).composeRule || {}
  Object.assign(formModel, {
    id: row?.id,
    localId: row?.localId,
    sourceFieldId: row?.sourceFieldId,
    targetFieldId: row?.targetFieldId,
    mappingMode: row?.mappingMode || 'SOURCE_VALUE',
    staticValue: row?.staticValue,
    valueMappingId: row?.valueMappingId,
    valueMapping: row?.valueMapping,
    composeRuleId: row?.composeRuleId || defaultComposeRule.value?.id,
    transformExpr: row?.transformExpr,
    sourceFieldPaths: row?.sourceFieldPaths || composeRule.sourceFieldPaths || [],
    separator: row?.separator ?? composeRule.separator ?? '',
  })
}

function buildTransformExpr() {
  return JSON.stringify({
    composeRule: {
      sourceFieldPaths: formModel.sourceFieldPaths || [],
      separator: formModel.separator || '',
    },
  })
}

function normalizeFormByMode() {
  if (formModel.mappingMode === 'SOURCE_VALUE') {
    formModel.staticValue = undefined
    formModel.valueMappingId = undefined
    formModel.composeRuleId = undefined
    formModel.transformExpr = undefined
    formModel.sourceFieldPaths = []
    formModel.separator = ''
  }

  if (formModel.mappingMode === 'STATIC_VALUE') {
    formModel.valueMappingId = undefined
    formModel.composeRuleId = undefined
    formModel.transformExpr = undefined
    formModel.sourceFieldPaths = []
    formModel.separator = ''
  }

  if (formModel.mappingMode === 'VALUE_MAPPING') {
    formModel.staticValue = undefined
    formModel.composeRuleId = undefined
    formModel.transformExpr = undefined
    formModel.sourceFieldPaths = []
    formModel.separator = ''
  }

  if (formModel.mappingMode === 'ADVANCED') {
    formModel.staticValue = undefined
    formModel.valueMappingId = undefined
    formModel.composeRuleId = defaultComposeRule.value?.id
  }
}

function validateForm() {
  if (!formModel.targetFieldId) {
    Message.warning('请选择目标字段')
    return false
  }
  if (!formModel.sourceFieldId) {
    Message.warning('请选择源字段')
    return false
  }
  if (formModel.mappingMode === 'STATIC_VALUE' && !formModel.staticValue) {
    Message.warning('请输入静态值')
    return false
  }
  if (formModel.mappingMode === 'VALUE_MAPPING' && !formModel.valueMappingId) {
    Message.warning('请选择值映射规则')
    return false
  }
  if (formModel.mappingMode === 'ADVANCED' && !(formModel.sourceFieldPaths || []).length) {
    Message.warning('请选择合成源字段')
    return false
  }
  return true
}

function handleOk() {
  normalizeFormByMode()

  if (!validateForm()) {
    return
  }

  const payload: FieldMappingRow = {
    ...formModel,
  }

  if (payload.mappingMode === 'ADVANCED') {
    payload.composeRuleId = payload.composeRuleId || defaultComposeRule.value?.id
    payload.transformExpr = buildTransformExpr()
  }

  emit('save', payload)
  emit('update:visible', false)
}

watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      resetForm(props.modelValue)
    }
  },
)

watch(
  () => formModel.mappingMode,
  () => {
    normalizeFormByMode()
  },
)
</script>

<template>
  <a-modal
    :visible="visible"
    width="720px"
    title="字段映射配置"
    unmount-on-close
    @ok="handleOk"
    @cancel="emit('update:visible', false)"
  >
    <a-form :model="formModel" layout="vertical">
      <a-form-item field="mappingMode" label="取值模式">
        <a-radio-group v-model="formModel.mappingMode" type="button">
          <a-radio
            v-for="item in mappingModeOptions"
            :key="item.value"
            :value="item.value"
          >
            {{ item.label }}
          </a-radio>
        </a-radio-group>
      </a-form-item>

      <a-form-item field="targetFieldId" label="目标字段">
        <a-select
          v-model="formModel.targetFieldId"
          allow-search
          placeholder="请选择目标字段"
        >
          <a-option
            v-for="item in targetFields"
            :key="item.id"
            :value="item.id"
          >
            {{ getFieldName(item) }} {{ getFieldPath(item) }}
          </a-option>
        </a-select>
      </a-form-item>

      <a-form-item field="sourceFieldId" label="源字段">
        <a-select
          v-model="formModel.sourceFieldId"
          allow-search
          placeholder="请选择源字段"
        >
          <a-option
            v-for="item in sourceFields"
            :key="item.id"
            :value="item.id"
          >
            {{ getFieldName(item) }} {{ getFieldPath(item) }}
          </a-option>
        </a-select>
      </a-form-item>

      <a-form-item
        v-if="formModel.mappingMode === 'STATIC_VALUE'"
        field="staticValue"
        label="静态值"
      >
        <a-input v-model="formModel.staticValue" placeholder="请输入固定取值" />
      </a-form-item>

      <a-form-item
        v-if="formModel.mappingMode === 'VALUE_MAPPING'"
        field="valueMappingId"
        label="值映射规则"
      >
        <a-select
          v-model="formModel.valueMappingId"
          allow-search
          placeholder="请选择值映射规则"
        >
          <a-option
            v-for="item in valueMappingOptions"
            :key="item.id"
            :value="item.id"
          >
            {{ getValueMappingName(item) }}
          </a-option>
        </a-select>
      </a-form-item>

      <template v-if="formModel.mappingMode === 'ADVANCED'">
        <a-form-item field="sourceFieldPaths" label="合成源字段">
          <a-select
            v-model="formModel.sourceFieldPaths"
            multiple
            allow-search
            placeholder="请选择需要拼接的源字段"
          >
            <a-option
              v-for="item in sourcePathOptions"
              :key="item.value"
              :value="item.value"
            >
              {{ item.label }}
            </a-option>
          </a-select>
        </a-form-item>

        <a-form-item field="separator" label="分隔符">
          <a-input
            v-model="formModel.separator"
            placeholder="例如 .、-、/、空格"
          />
        </a-form-item>
      </template>
    </a-form>
  </a-modal>
</template>
```

- [ ] **Step 2: 将 ADVANCED 区改成规则表驱动**

旧骨架只演示了固定的 `sourceFieldPaths + separator`。实际实现时要改成由 `composeRules`、`typeConversionRules` 和 `templateParams` 驱动：

```ts
const selectedComposeRule = computed(() =>
  props.composeRules.find((item) => String(item.id) === String(formModel.composeRuleId)),
)

const selectedTypeConversionRule = computed(() =>
  props.typeConversionRules.find((item) => String(item.id) === String(formModel.typeConversionRuleId)),
)

const composeTemplateParams = computed(() => parseTemplateParams(selectedComposeRule.value))
const typeConversionTemplateParams = computed(() => parseTemplateParams(selectedTypeConversionRule.value))

function defaultComposeRuleId() {
  return props.composeRules.find((item) => item.ruleCode === 'COMPOSE_SEPARATOR_VALUE')?.id
}
```

回显时从 `transformExpr` 解析合成参数和类型转换参数：

```ts
function resetAdvancedForm(row?: FieldMappingRow | null) {
  const config = parseJsonSafe<any>(row?.transformExpr, {})
  const composeRule = config.composeRule || {}
  const typeConversionRule = config.typeConversionRule || {}

  formModel.composeRuleId = row?.composeRuleId || defaultComposeRuleId()
  formModel.sourceFieldPaths = row?.sourceFieldPaths || composeRule.sourceFieldPaths || []
  formModel.separator = row?.separator ?? composeRule.separator ?? ''
  formModel.typeConversionRuleId = row?.typeConversionRuleId
  formModel.typeConversionParams = typeConversionRule
}
```

保存时根据当前表单生成 `transformExpr`：

```ts
function buildComposeRuleParams() {
  if (formModel.mappingMode !== 'ADVANCED' || !formModel.composeRuleId) {
    return undefined
  }
  return {
    sourceFieldPaths: formModel.sourceFieldPaths || [],
    separator: formModel.separator || '',
  }
}

function buildTypeConversionRuleParams() {
  if (!formModel.typeConversionRuleId) {
    return undefined
  }
  return {
    ...(formModel.typeConversionParams || {}),
  }
}

function buildCurrentTransformExpr() {
  return buildAdvancedTransformExpr({
    composeRule: buildComposeRuleParams(),
    typeConversionRule: buildTypeConversionRuleParams(),
  })
}
```

模板中新增类型转换配置区。`TYPE_CONVERSION` 区不只给 `ADVANCED` 用，后续也可以在其他 `mappingMode` 下保留：

```vue
<a-form-item label="类型转换规则">
  <a-select
    v-model="formModel.typeConversionRuleId"
    allow-clear
    allow-search
    placeholder="不转换"
  >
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

- [ ] **Step 3: 运行类型检查**

Run:

```bash
npm run build
```

Expected: 若项目里已有无关类型错误，记录错误文件；若错误来自新组件，立即修正。

---

## Task 2: Refactor FieldMappingConfig.vue As Container

**Files:**
- Modify: `src/views/task-management/task-list/module/FieldMappingConfig.vue`

- [ ] **Step 1: 引入弹框组件、状态和值映射规则列表**

在 `<script setup>` 中增加：

```ts
import { computed, onMounted, ref } from 'vue'
import FieldMappingEditModal from './FieldMappingEditModal.vue'

const editModalVisible = ref(false)
const editingRow = ref<FieldMappingRow | null>(null)
const valueMappingOptions = ref<ValueMappingOption[]>([])

function openCreateModal() {
  editingRow.value = null
  editModalVisible.value = true
}

function openEditModal(row: FieldMappingRow) {
  editingRow.value = { ...row }
  editModalVisible.value = true
}

async function loadValueMappingOptions() {
  const res = await valueMappingListApi({
    status: true,
  })
  valueMappingOptions.value = Array.isArray(res) ? res : []
}
```

`valueMappingListApi` 使用前端项目中 `/admin/value-mapping/list` 对应的接口方法；如果当前没有封装，则在现有 mapping API 文件中补一个 `POST /admin/value-mapping/list` 方法。

- [ ] **Step 2: 页面初始化时加载值映射规则**

在当前组件已有初始化逻辑中增加：

```ts
onMounted(() => {
  loadValueMappingOptions()
})
```

- [ ] **Step 3: 删除原内联新增表单**

移除顶部只支持“源字段 + 目标字段 + 添加”的内联表单，改成一个新增按钮：

```vue
<a-space style="margin-bottom: 12px">
  <a-button type="primary" @click="openCreateModal">新增映射</a-button>
</a-space>
```

- [ ] **Step 4: 保存弹框返回的映射行**

```ts
function handleSaveMapping(row: FieldMappingRow) {
  const normalized = normalizeFieldMapping(row, sourceFieldList.value, targetFieldList.value)
  const list = props.modelValue || []
  const index = list.findIndex((item) => item.localId === normalized.localId || (normalized.id && item.id === normalized.id))

  if (index >= 0) {
    const nextList = [...list]
    nextList[index] = {
      ...nextList[index],
      ...normalized,
    }
    emit('update:modelValue', nextList)
    return
  }

  emit('update:modelValue', [...list, normalized])
}
```

- [ ] **Step 5: 删除逻辑使用 localId 优先**

```ts
function handleDeleteMapping(row: FieldMappingRow) {
  const list = props.modelValue || []
  emit(
    'update:modelValue',
    list.filter((item) => {
      if (row.localId) {
        return item.localId !== row.localId
      }
      return item.id !== row.id
    }),
  )
}
```

- [ ] **Step 6: 在模板中挂载弹框**

```vue
<FieldMappingEditModal
  v-model:visible="editModalVisible"
  :model-value="editingRow"
  :source-fields="sourceFieldList"
  :target-fields="targetFieldList"
  :value-mapping-options="valueMappingOptions"
  @save="handleSaveMapping"
/>
```

- [ ] **Step 7: 表格操作列支持编辑和删除**

如果当前表格通过 `field-mapping.json` 配置操作列，则在操作插槽里增加：

```vue
<template #operation="{ record }">
  <a-space>
    <a-button type="text" size="mini" @click="openEditModal(record)">编辑</a-button>
    <a-popconfirm content="确认删除该字段映射？" @ok="handleDeleteMapping(record)">
      <a-button type="text" status="danger" size="mini">删除</a-button>
    </a-popconfirm>
  </a-space>
</template>
```

- [ ] **Step 8: 运行格式和构建**

Run:

```bash
npm run lint:eslint
npm run build
```

Expected: 新增和修改的 Vue 文件无 ESLint 和类型错误。

---

## Task 3: Update Field Mapping Table Columns

**Files:**
- Modify: `src/pageconfig/field-mapping.json`

- [ ] **Step 1: 增加映射模式列**

在源字段、目标字段后增加：

```json
{
  "title": "映射模式",
  "dataIndex": "mappingModeName",
  "width": 120
}
```

- [ ] **Step 2: 增加配置摘要列**

```json
{
  "title": "映射配置",
  "dataIndex": "composeDescription",
  "ellipsis": true
}
```

- [ ] **Step 3: 操作列增加编辑动作**

确保操作列包含 `operation` 插槽，供 `FieldMappingConfig.vue` 渲染编辑和删除按钮。

- [ ] **Step 4: 验证页面表格渲染**

Run:

```bash
npm run build
```

Expected: `field-mapping.json` 结构合法，页面编译通过。

---

## Task 4: Normalize And Clean Submit Payload In TaskEdit.vue

**Files:**
- Modify: `src/views/task-management/task-list/module/TaskEdit.vue`

- [ ] **Step 1: 增加提交清理函数**

```ts
const FRONTEND_ONLY_KEYS = [
  'localId',
  'mappingModeName',
  'sourceFieldName',
  'targetFieldName',
  'composeDescription',
  'sourceFieldPaths',
  'separator',
  'ruleConfig',
  'valueMapping',
]

function cleanFieldMappingForSubmit(row: any) {
  const payload = { ...row }

  FRONTEND_ONLY_KEYS.forEach((key) => {
    delete payload[key]
  })

  payload.mappingMode = payload.mappingMode || 'SOURCE_VALUE'

  if (payload.mappingMode === 'SOURCE_VALUE') {
    delete payload.staticValue
    delete payload.valueMappingId
    delete payload.conditionRuleId
    delete payload.composeRuleId
    if (!payload.defaultRuleId && !payload.typeConversionRuleId) {
      delete payload.transformExpr
    }
  }

  if (payload.mappingMode === 'STATIC_VALUE') {
    delete payload.valueMappingId
    delete payload.defaultValue
    delete payload.defaultRuleId
    delete payload.conditionRuleId
    delete payload.composeRuleId
    if (!payload.typeConversionRuleId) {
      delete payload.transformExpr
    }
  }

  if (payload.mappingMode === 'VALUE_MAPPING') {
    delete payload.staticValue
    delete payload.defaultValue
    delete payload.defaultRuleId
    delete payload.conditionRuleId
    delete payload.composeRuleId
    if (!payload.typeConversionRuleId) {
      delete payload.transformExpr
    }
  }

  if (payload.mappingMode === 'ADVANCED') {
    delete payload.staticValue
    delete payload.valueMappingId
  }

  return payload
}

function buildSubmitData() {
  return {
    ...formModel.value,
    requestFieldMappingList: (formModel.value.requestFieldMappingList || []).map(cleanFieldMappingForSubmit),
    responseFieldMappingList: (formModel.value.responseFieldMappingList || []).map(cleanFieldMappingForSubmit),
  }
}
```

- [ ] **Step 2: 保存和更新时使用 buildSubmitData**

将原来直接提交 `formModel.value` 的逻辑改为：

```ts
const submitData = buildSubmitData()
await saveOrUpdateApi(submitData)
```

实际 API 方法名以当前文件为准，只替换提交对象，不改变接口调用方式。

- [ ] **Step 3: 详情回显后补默认 mappingMode**

加载详情并赋值后，对两个列表做兼容：

```ts
formModel.value.requestFieldMappingList = (formModel.value.requestFieldMappingList || []).map((item: any) => ({
  ...item,
  localId: item.localId || `fm_${Date.now()}_${Math.random().toString(16).slice(2)}`,
  mappingMode: item.mappingMode || 'SOURCE_VALUE',
}))

formModel.value.responseFieldMappingList = (formModel.value.responseFieldMappingList || []).map((item: any) => ({
  ...item,
  localId: item.localId || `fm_${Date.now()}_${Math.random().toString(16).slice(2)}`,
  mappingMode: item.mappingMode || 'SOURCE_VALUE',
}))
```

- [ ] **Step 4: 验证提交 payload**

在浏览器 Network 中检查保存请求：

普通字段映射应该包含：

```json
{
  "sourceFieldId": 10,
  "targetFieldId": 20,
  "mappingMode": "SOURCE_VALUE"
}
```

高级合成映射应该包含：

```json
{
  "sourceFieldId": 10,
  "targetFieldId": 20,
  "mappingMode": "ADVANCED",
  "composeRuleId": 30001,
  "transformExpr": "{\"composeRule\":{\"sourceFieldPaths\":[\"/files/fileName\",\"/files/fileUrl\"],\"separator\":\".\"}}"
}
```

不应该包含：

```json
{
  "localId": "fm_xxx",
  "mappingModeName": "高级规则",
  "composeDescription": "/files/fileName . /files/fileUrl",
  "sourceFieldPaths": ["/files/fileName", "/files/fileUrl"],
  "separator": "."
}
```

---

## Task 5: Manual Verification

**Files:**
- Verify: `src/views/task-management/task-list/module/TaskEdit.vue`
- Verify: `src/views/task-management/task-list/module/FieldMappingConfig.vue`
- Verify: `src/views/task-management/task-list/module/FieldMappingEditModal.vue`

- [ ] **Step 1: 启动前端**

Run:

```bash
npm run dev
```

Expected: Vite 启动成功，浏览器能打开任务编辑页面。

- [ ] **Step 2: 验证普通字段映射**

操作：

1. 打开任务编辑。
2. 在请求字段映射中新增映射。
3. 选择取值模式 `普通字段`。
4. 选择源字段 `/organizationList/objectId`。
5. 选择目标字段 `/organizationList/id`。
6. 保存任务。

Expected payload row:

```json
{
  "sourceFieldId": 10,
  "targetFieldId": 20,
  "mappingMode": "SOURCE_VALUE"
}
```

- [ ] **Step 3: 验证高级合成映射**

操作：

1. 新增映射。
2. 选择取值模式 `高级规则`。
3. 源字段选择任一用于满足字段映射外键约束的源字段。
4. 目标字段选择需要接收合成值的字段。
5. 合成源字段选择 `/files/fileName` 和 `/files/fileUrl`。
6. 分隔符输入 `.`。
7. 保存任务。

Expected payload row:

```json
{
  "sourceFieldId": 10,
  "targetFieldId": 20,
  "mappingMode": "ADVANCED",
  "composeRuleId": 30001,
  "transformExpr": "{\"composeRule\":{\"sourceFieldPaths\":[\"/files/fileName\",\"/files/fileUrl\"],\"separator\":\".\"}}"
}
```

- [ ] **Step 4: 验证编辑回显**

操作：

1. 保存后重新进入任务编辑页面。
2. 点击高级合成映射的编辑按钮。

Expected:

```json
{
  "sourceFieldPaths": ["/files/fileName", "/files/fileUrl"],
  "separator": "."
}
```

页面能正确回显两个合成源字段和分隔符。

- [ ] **Step 5: 验证删除未保存新行**

操作：

1. 新增一条字段映射但不保存任务。
2. 在列表中删除这条新映射。

Expected: 删除成功，不依赖 `sourceFieldId`，不会误删其他相同源字段的映射。

---

## Future Frontend Phases

下面是字段映射后续仍建议纳入前端改造的阶段。当前阶段先完成 `mappingMode`、字段合成、类型转换；后续按优先级逐步推进。

### Phase A: 默认值规则配置

目标：把 `defaultValue/defaultRuleId/defaultValueRule` 做成页面可配置能力，替代隐藏 JSON。

后端接口：

- `POST /admin/mapping-rule/list`，请求体 `{ "ruleType": "DEFAULT", "status": true }`
- 任务保存仍走 `POST /admin/transform-task/save`
- 任务更新仍走 `POST /admin/transform-task/update`

页面改造：

- 在 `SOURCE_VALUE` 和 `ADVANCED` 下展示默认值配置区。
- 支持规则：
  - `DEFAULT_STATIC_VALUE`
  - `DEFAULT_CONFIG_VALUE`
  - `DEFAULT_EXPRESSION_VALUE`
- 根据 `templateParams` 渲染参数。
- 不开放任意 SpEL；`EXPRESSION` 先做受控表达式枚举或后端预置表达式选择。

提交示例：

```json
{
  "sourceFieldId": 10,
  "targetFieldId": 20,
  "mappingMode": "SOURCE_VALUE",
  "defaultRuleId": 10001,
  "transformExpr": "{\"defaultValueRule\":{\"value\":\"UNKNOWN\"}}"
}
```

验收：

- `SOURCE_VALUE` 源值为空时可使用默认值。
- `STATIC_VALUE`、`VALUE_MAPPING` 不显示默认值规则。
- 切换到不支持默认值的模式时清理 `defaultRuleId/defaultValue/transformExpr.defaultValueRule`。

### Phase B: 条件映射规则配置

目标：让业务可以配置“满足条件才映射”，例如 `source.status = PAID` 时才映射付款时间。

后端接口：

- `POST /admin/mapping-rule/list`，请求体 `{ "ruleType": "CONDITION", "status": true }`

页面改造：

- 在 `ADVANCED` 下展示条件映射配置区。
- 支持规则：
  - `CONDITION_SOURCE_EQ_VALUE`
  - `CONDITION_SOURCE_NOT_EMPTY`
- `SOURCE_FIELD_PATH` 参数用源字段路径选择器，不让业务手填路径。
- `rightValue` 用文本输入或按字段类型渲染输入控件。

提交示例：

```json
{
  "sourceFieldId": 10,
  "targetFieldId": 20,
  "mappingMode": "ADVANCED",
  "conditionRuleId": 20001,
  "transformExpr": "{\"conditionRule\":{\"leftPath\":\"/status\",\"rightValue\":\"PAID\"}}"
}
```

验收：

- 条件不满足时目标字段不输出。
- 条件满足时继续执行合成、默认值、类型转换。
- 切换出 `ADVANCED` 时清理 `conditionRuleId`。

### Phase C: 映射通用规则管理页

目标：让管理员维护 `sys_mapping_rule`，但业务配置页只选择已启用规则。

后端接口：

- `POST /admin/mapping-rule/page?current=1&size=10`
- `POST /admin/mapping-rule/list`
- `GET /admin/mapping-rule/getById?id={id}`
- `POST /admin/mapping-rule/save`
- `POST /admin/mapping-rule/update`
- `DELETE /admin/mapping-rule/delete?id={id}`

#### Phase C.1: API 封装

建议新增或补充前端 API 文件：

- `src/api/mapping/mapping-rule.ts`

```ts
export type MappingRuleType = 'DEFAULT' | 'CONDITION' | 'COMPOSE' | 'TYPE_CONVERSION'

export interface MappingRuleQuery {
  id?: number
  ruleCode?: string
  ruleName?: string
  ruleType?: MappingRuleType
  status?: boolean
}

export interface MappingRulePayload {
  id?: number
  ruleCode: string
  ruleName: string
  ruleType: MappingRuleType
  ruleConfig: string
  templateParams?: string
  status: boolean
}

export interface MappingRuleVO extends MappingRulePayload {
  id: number
  createdBy?: string
  createdAt?: string
  updatedBy?: string
  updatedAt?: string
}

export function pageMappingRule(params: { current: number; size: number }, data: MappingRuleQuery) {
  return request.post('/admin/mapping-rule/page', data, { params })
}

export function listMappingRule(data: MappingRuleQuery) {
  return request.post<MappingRuleVO[]>('/admin/mapping-rule/list', data)
}

export function getMappingRuleById(id: number) {
  return request.get<MappingRuleVO>('/admin/mapping-rule/getById', { params: { id } })
}

export function saveMappingRule(data: MappingRulePayload) {
  return request.post<boolean>('/admin/mapping-rule/save', data)
}

export function updateMappingRule(data: MappingRulePayload) {
  return request.post<boolean>('/admin/mapping-rule/update', data)
}

export function deleteMappingRule(id: number) {
  return request.delete<boolean>('/admin/mapping-rule/delete', { params: { id } })
}
```

#### Phase C.2: 页面与配置文件

建议新增页面：

- `src/views/mapping-management/mapping-rule/index.vue`
- `src/views/mapping-management/mapping-rule/module/MappingRuleEditModal.vue`
- `src/views/mapping-management/mapping-rule/module/TemplateParamsEditor.vue`
- `src/views/mapping-management/mapping-rule/utils.ts`
- `src/pageconfig/mapping-rule.json`

如果前端已有映射管理目录，优先复用现有目录命名，不要为了这个功能单独建一套风格。

`src/pageconfig/mapping-rule.json` 建议列：

```json
[
  {
    "title": "规则编码",
    "dataIndex": "ruleCode",
    "width": 180
  },
  {
    "title": "规则名称",
    "dataIndex": "ruleName",
    "width": 180
  },
  {
    "title": "规则类型",
    "dataIndex": "ruleTypeName",
    "width": 140
  },
  {
    "title": "状态",
    "dataIndex": "status",
    "slotName": "status",
    "width": 100
  },
  {
    "title": "更新时间",
    "dataIndex": "updatedAt",
    "width": 180
  },
  {
    "title": "操作",
    "slotName": "operation",
    "width": 180,
    "fixed": "right"
  }
]
```

#### Phase C.3: 列表页

`index.vue` 功能：

- 搜索条件：
  - `ruleCode`
  - `ruleName`
  - `ruleType`
  - `status`
- 表格操作：
  - 新增
  - 编辑
  - 查看
  - 删除
  - 启用/禁用可先通过编辑状态实现，不单独做快捷开关
- 分页调用：
  - `POST /admin/mapping-rule/page?current=1&size=10`

规则类型枚举：

```ts
const RULE_TYPE_OPTIONS = [
  { label: '默认值', value: 'DEFAULT' },
  { label: '条件映射', value: 'CONDITION' },
  { label: '字段合成', value: 'COMPOSE' },
  { label: '类型转换', value: 'TYPE_CONVERSION' },
]
```

#### Phase C.4: 编辑弹框

`MappingRuleEditModal.vue` 表单字段：

- `ruleCode`
- `ruleName`
- `ruleType`
- `ruleConfig`
- `templateParams`
- `status`

基础校验：

```ts
function parseJsonStrict(value: string, fieldName: string) {
  try {
    return JSON.parse(value)
  } catch (error) {
    throw new Error(`${fieldName} 不是合法 JSON`)
  }
}

function validateRuleForm(formModel: MappingRulePayload) {
  if (!formModel.ruleCode) {
    return '请输入规则编码'
  }
  if (!formModel.ruleName) {
    return '请输入规则名称'
  }
  if (!formModel.ruleType) {
    return '请选择规则类型'
  }
  if (!formModel.ruleConfig) {
    return '请输入规则配置'
  }

  const ruleConfig = parseJsonStrict(formModel.ruleConfig, '规则配置')
  const templateParams = formModel.templateParams
    ? parseJsonStrict(formModel.templateParams, '模板参数')
    : []

  if (formModel.templateParams && !Array.isArray(templateParams)) {
    return '模板参数必须是数组 JSON'
  }

  return ''
}
```

提交前格式化 JSON：

```ts
function formatJson(value?: string) {
  if (!value) {
    return ''
  }
  return JSON.stringify(JSON.parse(value), null, 2)
}
```

#### Phase C.5: 模板参数编辑器

`TemplateParamsEditor.vue` 不建议让管理员直接手写数组 JSON。建议用表格编辑：

字段：

- `name`
- `label`
- `type`
- `required`
- `defaultStrategy`

参数类型选项：

```ts
const TEMPLATE_PARAM_TYPE_OPTIONS = [
  { label: '源字段路径多选', value: 'SOURCE_FIELD_PATHS' },
  { label: '源字段路径单选', value: 'SOURCE_FIELD_PATH' },
  { label: '文本', value: 'TEXT' },
  { label: '数字', value: 'NUMBER' },
  { label: '下拉', value: 'SELECT' },
  { label: '文本数组', value: 'TEXT_ARRAY' },
  { label: '表达式', value: 'EXPRESSION' },
]
```

默认策略选项：

```ts
const DEFAULT_STRATEGY_OPTIONS = [
  { label: '无', value: '' },
  { label: '当前源字段', value: 'CURRENT_SOURCE_FIELD' },
]
```

编辑器对外使用：

```vue
<TemplateParamsEditor v-model="templateParamsList" />
```

弹框内部保存时转换成 JSON：

```ts
formModel.templateParams = JSON.stringify(templateParamsList.value, null, 2)
```

#### Phase C.6: 规则模板辅助生成

为了减少管理员写错 `ruleConfig`，编辑页可以按 `ruleType` 提供“插入模板”按钮。

默认模板：

```ts
const RULE_CONFIG_TEMPLATES = {
  DEFAULT: '{"type":"STATIC","value":"${value}"}',
  CONDITION: '{"leftPath":"${sourceFieldPath}","operator":"EQ","rightValue":"${rightValue}"}',
  COMPOSE: '{"type":"TEMPLATE","sourceFieldPaths":["${sourceFieldPaths}"],"separator":"${separator}"}',
  TYPE_CONVERSION: '{"type":"DATE_FORMAT","sourcePattern":"${sourcePattern}","targetPattern":"${targetPattern}"}',
}
```

常用 `templateParams` 模板：

```ts
const TEMPLATE_PARAMS_TEMPLATES = {
  DEFAULT_STATIC_VALUE: [
    { name: 'value', label: '默认值', type: 'TEXT', required: true },
  ],
  CONDITION_SOURCE_EQ_VALUE: [
    { name: 'sourceFieldPath', label: '条件源字段', type: 'SOURCE_FIELD_PATH', required: true, defaultStrategy: 'CURRENT_SOURCE_FIELD' },
    { name: 'rightValue', label: '比较值', type: 'TEXT', required: true },
  ],
  COMPOSE_SEPARATOR_VALUE: [
    { name: 'sourceFieldPaths', label: '合成源字段', type: 'SOURCE_FIELD_PATHS', required: true },
    { name: 'separator', label: '分隔符', type: 'TEXT', required: true },
  ],
  TYPE_DATE_FORMAT_VALUE: [
    { name: 'sourcePattern', label: '源日期格式', type: 'TEXT', required: true },
    { name: 'targetPattern', label: '目标日期格式', type: 'TEXT', required: true },
  ],
}
```

#### Phase C.7: 内置规则保护

建议对系统内置规则做前端保护：

- `ruleCode` 以当前 SQL 初始化的编码为准。
- 编辑内置规则时允许改 `ruleName/status`，谨慎修改 `ruleConfig/templateParams`。
- 删除内置规则时二次确认。

内置规则编码：

```ts
const BUILTIN_RULE_CODES = [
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
]
```

#### Phase C.8: 与字段映射弹框联动

规则管理页保存成功后，字段映射弹框再次打开时应重新拉取：

- `ruleType = COMPOSE`
- `ruleType = TYPE_CONVERSION`
- 后续：
  - `ruleType = DEFAULT`
  - `ruleType = CONDITION`

不建议在前端长期缓存规则列表。规则状态变更后，业务配置页应该能及时反映。

验收：

- 保存非法 JSON 时前端拦截。
- 禁用规则不出现在字段映射弹框的规则选择器里。
- 更新规则模板不会自动改写历史字段映射快照，历史任务仍按保存时快照执行。
- 列表页能按规则类型、状态筛选。
- 模板参数编辑器输出的 `templateParams` 是数组 JSON。
- 新增一条 `TYPE_CONVERSION` 规则并启用后，字段映射弹框能在类型转换下拉中看到。

### Phase D: 字段映射预览/调试

目标：让业务在保存前看到字段映射结果，减少靠后端日志排查。

后端接口现状：

- 当前文档未发现专用预览接口。
- 如果后端后续新增，建议路径为 `POST /admin/field-mapping/preview` 或 `POST /admin/transform-task/previewMapping`。

页面改造：

- 在字段映射弹框增加“预览”按钮。
- 输入一段源 JSON。
- 前端提交当前字段映射配置和源 JSON。
- 展示：
  - 读取到的源值
  - 合成后的值
  - 默认值是否生效
  - 类型转换后的最终值
  - 跳过原因，例如 `CONDITION_NOT_MATCHED`

验收：

- 不保存任务也能预览当前配置。
- 预览 payload 不污染正式保存 payload。
- 预览失败展示后端错误信息，例如日期格式不匹配、数字转换失败。

### Phase E: 配置摘要和可读性优化

目标：字段映射列表不用点编辑也能看懂配置。

页面改造：

- `mappingModeName` 显示模式中文名。
- `composeDescription` 显示合成摘要，例如 `/files/fileName . /files/fileUrl`。
- `typeConversionDescription` 显示转换摘要，例如 `日期 yyyyMMdd -> yyyy-MM-dd`。
- `valueMappingDescription` 显示值映射规则名称。
- `conditionDescription` 显示条件摘要，例如 `/status = PAID`。
- `defaultDescription` 显示默认值摘要。

验收：

- 表格摘要不进入后端保存 payload。
- 编辑回显以 ID 和 `transformExpr` 为准，不依赖摘要反解析。

---

## Acceptance Checklist

- [ ] 普通映射旧数据没有 `mappingMode` 时，页面按 `SOURCE_VALUE` 展示。
- [ ] 普通映射仍支持 `/userCode`、`/organizationList`、`/organizationList/objectId` 这类路径结构。
- [ ] `/organizationList/objectId -> /organizationList/id` 可以正常配置为普通字段映射。
- [ ] 历史迁移出来的 `VALUE_MAPPING + valueMappingId` 能在编辑弹框中正确回显。
- [ ] 值映射模式保存时提交 `sourceFieldId`、`targetFieldId`、`mappingMode=VALUE_MAPPING`、`valueMappingId`。
- [ ] 从值映射模式切换到其他模式时，提交 payload 不包含 `valueMappingId`。
- [ ] 值映射模式不再从 `ApiRequestField.valueMappingId` 读取配置。
- [ ] 高级合成映射页面只要求业务人员选择字段和填写分隔符。
- [ ] 前端不生成 `${fileName}.${fileUrl}` 模板。
- [ ] `separator` 只进入保存 payload 的 `transformExpr.composeRule.separator`。
- [ ] 提交 payload 不包含 `localId`、展示名称、配置摘要、`valueMapping` 明细等前端临时字段。
- [ ] `npm run build` 通过。
- [ ] `npm run lint:eslint` 对新增修改文件无新增问题。

---

## Suggested Commits

```bash
git add src/views/task-management/task-list/module/FieldMappingEditModal.vue
git add src/views/task-management/task-list/module/FieldMappingConfig.vue
git commit -m "feat: add field mapping edit modal"

git add src/pageconfig/field-mapping.json
git add src/views/task-management/task-list/module/TaskEdit.vue
git commit -m "feat: support advanced field mapping payload"
```
