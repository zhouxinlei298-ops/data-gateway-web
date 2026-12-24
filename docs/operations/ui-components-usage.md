# `@sparkzxl` 组件与类型在本项目中的用法

> **📌 文档定位**　类型：操作指南 · 受众：前端开发 · 状态：活文档 · 真相源：代码（冲突时以代码为准）

本文档说明 `data-gateway-web` 如何使用下面两个共享包，并给出本项目推荐的开发示例。

- `@sparkzxl/ui-components`
  - 本地源码：`/Users/zhouxinlei/IdeaProjects/apollo-user-project/spark/sparkzxl-component-library/packages/ui-components`
  - 提供配置化表单、表格、选择器、上传、请求封装、认证缓存等能力。
- `@sparkzxl/shared-types`
  - 本地源码：`/Users/zhouxinlei/IdeaProjects/apollo-user-project/spark/sparkzxl-component-library/packages/shared-types`
  - 提供 `FormRecord`、`TableRecord`、`FieldRecord`、`PageParam`、`PageRecord` 等共享类型。

## 本项目接入位置

### 入口初始化请求模块

`src/main.ts` 中初始化 `requestSecure`：

```ts
import defaultSettings from '@/config/setting.config';
import { requestSecure } from '@sparkzxl/ui-components';

requestSecure.init({
  baseUrl: import.meta.env.VITE_APP_BASE_API,
  tokenHeader: defaultSettings.tokenHeader,
  tokenType: 'Bearer',
  defaultTenantId: defaultSettings.tenantId,
  loginUrl: '/login',
  logoutUrl: '/api/oauth/logout',
  globalHeaders: {},
  timeout: 15000,
});
```

开发环境下，`VITE_APP_BASE_API` 为 `/api`，`config/vite.config.dev.mts` 会把 `/api` 代理到后端服务。

### 全局注册组件

`src/components/index.ts` 从组件库注册了本项目常用组件：

```ts
import {
  Breadcrumb,
  PTable,
  QueryForm as QueryFormBase,
  EditForm as EditFormBase,
  EditModal as EditModalBase,
  SelectDS,
  createDependenciesWrapper,
} from '@sparkzxl/ui-components';
```

本项目没有直接使用组件库原始 `EditForm`，而是用 `createDependenciesWrapper` 注入了项目内的 `CustomUpload`：

```ts
const EditForm = createDependenciesWrapper({
  component: EditFormBase,
  name: 'EditForm',
  dependencies: {
    components: {
      customUpload: {
        component: CustomUpload,
        getProps: (field: any) => ({
          type: field.fileType,
          accept: field.fileAccept,
          limit: field.fileLimit ?? 1,
        }),
      },
    },
  },
  withSlots: true,
});
```

因此业务页面可以直接使用全局组件：

```vue
<QueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
<PTable :data="tableData" :config="tableConfig" @event="handleEvent" />
<EditModal v-model:visible="visible" :data="editData" :config="editFormConfig" />
```

## 推荐页面结构

本项目后台列表页通常由四类文件组成：

```text
src/api/example.ts
src/pageconfig/example.json
src/router/modules/example.ts
src/views/example-management/example-list/index.vue
```

职责分工：

- `api/*.ts`：封装后端资源接口。
- `pageconfig/*.json`：描述查询表单、表格列、顶部按钮和行操作按钮。
- `views/**/index.vue`：维护页面状态、分页、弹窗开关、事件分发。
- `router/modules/*.ts`：把页面挂到菜单和路由。

## `requestSecure` 用法

`requestSecure` 会自动处理：

- `baseURL`
- token header
- `tenantId`
- `X-Request-ID`
- JSON 响应中的 `success/code/result`
- 401/403 和业务错误提示
- 网络错误重试

后端成功响应需要符合组件库约定：

```ts
interface HttpResponse<T> {
  code: number;
  message: string;
  success: boolean;
  errorCode: string;
  errorMessage: string;
  result: T;
}
```

响应拦截器会直接返回 `result`，所以业务 API 可以这样写：

```ts
import { requestSecure } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

export interface ExampleQuery {
  code?: string;
  name?: string;
}

export interface ExampleVO {
  id: number | string;
  code: string;
  name: string;
  status: boolean;
}

const api = {
  page: '/admin/example/page',
  getById: '/admin/example/getById',
  save: '/admin/example/save',
  update: '/admin/example/update',
  delete: '/admin/example/delete',
};

export function page(pageParam: PageParam, queryParam: ExampleQuery) {
  return requestSecure.post<PageRecord<ExampleVO>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function getById(param: { id: number | string }) {
  return requestSecure.get<ExampleVO>({ url: api.getById, params: param });
}

export function save(param: Partial<ExampleVO>) {
  return requestSecure.post<boolean>({ url: api.save, data: param });
}

export function update(param: Partial<ExampleVO>) {
  return requestSecure.post<boolean>({ url: api.update, data: param });
}

export function deleteById(param: { id: number | string }) {
  return requestSecure.delete<boolean>({ url: api.delete, params: param });
}
```

文件下载使用 `responseType: 'blob'`：

```ts
export function exportJson(queryParam: ExampleQuery) {
  return requestSecure.post<Blob>({
    url: '/admin/example/export',
    data: queryParam,
    responseType: 'blob',
  });
}
```

## `QueryForm` 用法

`QueryForm` 根据 `FormRecord` 渲染查询条件和按钮。

### 常用 Props 和事件

```vue
<QueryForm
  v-model="queryParam"
  :config="queryFormConfig"
  :debounce-delay="200"
  @event="handleEvent"
/>
```

- `v-model`：查询模型对象。
- `config`：`FormRecord`。
- `debounceDelay`：按钮事件防抖时间，默认 `200`。
- `@event`：点击按钮时触发，参数为按钮配置中的 `method`。

`method: "reset"` 是内置方法，会重置查询表单，不会向父组件派发 `event`。

### 查询表单配置示例

```json
{
  "queryForm": {
    "ref": "queryForm",
    "fieldList": [
      {
        "fieldCode": "code",
        "fieldName": "编码",
        "description": "请输入编码",
        "fieldType": "text"
      },
      {
        "fieldCode": "status",
        "fieldName": "状态",
        "description": "请选择状态",
        "fieldType": "select",
        "datasource": {
          "type": "local",
          "multiple": false,
          "data": [
            { "label": "启用", "value": true },
            { "label": "禁用", "value": false }
          ],
          "config": {
            "url": "",
            "parameter": null,
            "method": "get"
          }
        }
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
        "method": "reset",
        "eventType": "reset",
        "icon": "refresh",
        "label": "重置"
      }
    ]
  }
}
```

### 查询表单支持的字段类型

`QueryForm` 内置支持：

| 字段类型 | 渲染组件 |
| --- | --- |
| `text` | `a-input` |
| `select` | `SelectDS` |
| `select_tree` | `SelectTree` |
| `select_area_tree` | `SelectAreaTree` |
| `date_select` | `a-date-picker` |
| `date_range_select` | `a-range-picker` |
| `datetime_range_select` | 带时间的 `a-range-picker` |

## `PTable` 用法

`PTable` 根据 `TableRecord` 渲染表格、顶部按钮、行操作、分页、列过滤和列排序。

### 常用 Props 和事件

```vue
<PTable
  :scrollbar="true"
  :scroll="{ y: 520 }"
  :data="tableData"
  :loading="loading"
  pagination
  :total="pageTotal"
  :config="tableConfig"
  :page-param="pageParam"
  @update:page="updatePageParam"
  @event="handleEvent"
/>
```

- `data`：表格数据。
- `config`：`TableRecord`。
- `pagination`：是否显示分页。
- `total`：总数。
- `pageParam`：分页参数，形如 `{ current: 1, size: 10 }`。
- `@update:page`：分页变化时触发。
- `@event`：顶部按钮、行操作按钮和刷新按钮触发，参数为 `method` 和可选 `row`。

注意：分页变化时，`PTable` 会同时触发：

```ts
emit('update:page', pageParam);
emit('event', refreshMethod);
```

如果页面在 `updatePageParam` 中已经调用了 `fetchData()`，并且 `refreshMethod` 也绑定到 `search`，可能出现重复查询。当前项目页面多采用在 `updatePageParam` 中主动查询的写法，配置 `refreshMethod` 时要留意这一点。

### 表格配置示例

```json
{
  "tableConfig": {
    "ref": "tableForm",
    "refreshMethod": "search",
    "fieldList": [
      {
        "fieldCode": "code",
        "fieldName": "编码",
        "fieldType": "text",
        "width": 180
      },
      {
        "fieldCode": "name",
        "fieldName": "名称",
        "fieldType": "text"
      },
      {
        "fieldCode": "statusName",
        "fieldName": "状态",
        "fieldType": "status",
        "align": "center",
        "width": 90
      },
      {
        "fieldCode": "operation",
        "fieldName": "操作",
        "fieldType": "operation",
        "align": "center",
        "width": 140,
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
    "buttonList": [
      {
        "type": "primary",
        "eventType": "save",
        "method": "add",
        "label": "新建",
        "icon": "plus"
      }
    ]
  }
}
```

### 表格字段类型

`PTable` 默认支持这些特殊单元格：

| 字段类型 | 用途 |
| --- | --- |
| `text` | 普通文本 |
| `operation` | 行操作按钮 |
| `status` | 状态展示 |
| `tagList` | 标签列表 |
| `image` | 图片 |
| `buttonList` | 单元格按钮组 |
| `slot` | 使用具名插槽自定义渲染 |

自定义插槽示例：

```json
{
  "fieldCode": "ruleConfig",
  "fieldName": "规则配置",
  "fieldType": "slot",
  "slotKey": "ruleConfig"
}
```

```vue
<PTable :data="tableData" :config="tableConfig">
  <template #ruleConfig="{ record }">
    <a-typography-paragraph :ellipsis="{ rows: 2 }">
      {{ record.ruleConfig }}
    </a-typography-paragraph>
  </template>
</PTable>
```

## 推荐列表页完整示例

这是本项目最常见、也最推荐的页面模式：`QueryForm + PTable + 自定义弹窗 + 手动 API`。

```vue
<template>
  <div>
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
    <ExampleEditModal
      v-model:visible="editVisible"
      :title="editTitle"
      :data="editParam"
      @save="handleSave"
    />
  </div>
</template>

<script setup lang="ts">
  import { Message } from '@arco-design/web-vue';
  import jsonConfig from '@/pageconfig/example.json';
  import useEventHandle from '@/hooks/eventHandler';
  import useLoading from '@/hooks/loading';
  import { FormRecord, TableRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { deleteById, page, save, update, ExampleQuery, ExampleVO } from '@/api/example';
  import ExampleEditModal from './module/ExampleEditModal.vue';

  const { loading, setLoading } = useLoading(true);
  const queryParam = ref<ExampleQuery>({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const pageTotal = ref(0);
  const tableData = ref<ExampleVO[]>([]);
  const editVisible = ref(false);
  const editTitle = ref('新建');
  const editParam = ref<Partial<ExampleVO>>({});

  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };
  const tableScroll = { y: (window.innerHeight * 45) / 100 };

  async function fetchData() {
    setLoading(true);
    try {
      const pageData = await page(pageParam.value, queryParam.value);
      tableData.value = pageData.records || [];
      pageTotal.value = Number.parseInt(`${pageData.total || 0}`, 10);
    } finally {
      setLoading(false);
    }
  }

  function addData() {
    editTitle.value = '新建';
    editParam.value = { status: true };
    editVisible.value = true;
  }

  function editData(row: ExampleVO) {
    editTitle.value = '编辑';
    editParam.value = { ...row };
    editVisible.value = true;
  }

  async function deleteData(row: ExampleVO) {
    const success = await deleteById({ id: row.id });
    if (success) {
      Message.success('删除成功');
      await fetchData();
    } else {
      Message.error('删除失败');
    }
  }

  async function handleSave(payload: Partial<ExampleVO>) {
    const success = payload.id ? await update(payload) : await save(payload);
    if (success) {
      Message.success('保存成功');
      editVisible.value = false;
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
```

## `EditModal + EditForm` 自提交模式

如果表单可以完全通过配置描述，并且保存/更新接口不需要额外业务处理，可以使用组件库的自提交模式。

### 表单配置示例

```json
{
  "editForm": {
    "ref": "editForm",
    "title": "示例配置",
    "layout": "horizontal",
    "fieldList": [
      {
        "fieldCode": "code",
        "fieldName": "编码",
        "description": "请输入编码",
        "fieldType": "text",
        "required": true
      },
      {
        "fieldCode": "name",
        "fieldName": "名称",
        "description": "请输入名称",
        "fieldType": "text",
        "required": true
      },
      {
        "fieldCode": "status",
        "fieldName": "状态",
        "fieldType": "switch",
        "required": false
      }
    ],
    "eventList": [
      {
        "eventType": "load",
        "type": "http",
        "config": {
          "url": "/admin/example/getById",
          "method": "get",
          "parameter": "{}"
        }
      },
      {
        "eventType": "submit-save",
        "type": "http",
        "config": {
          "url": "/admin/example/save",
          "method": "post",
          "parameter": "{}"
        }
      },
      {
        "eventType": "submit-update",
        "type": "http",
        "config": {
          "url": "/admin/example/update",
          "method": "post",
          "parameter": "{}"
        }
      }
    ]
  }
}
```

### 页面使用

```vue
<EditModal
  v-model:visible="editVisible"
  title="编辑示例"
  :data="editParam"
  :config="editFormConfig"
  @event="handleEvent"
/>
```

`EditModal` 点击确定时会调用内部 `EditForm.validateAndSubmit()`：

- 表单校验失败：不关闭弹窗。
- 有 `id`：使用 `submit-update`。
- 无 `id`：使用 `submit-save`。
- 提交成功：组件内部发出 `event: search`，父页面可复用 `handleEvent` 刷新列表。

适合使用自提交模式的场景：

- 表单字段都能被 `FormRecord.fieldList` 描述。
- 保存前不需要复杂数据转换。
- 保存成功后的动作只是关闭弹窗和刷新列表。

不适合的场景：

- 需要编辑复杂 JSON、树结构、字段映射、模板参数。
- 保存前需要组装多个子组件的数据。
- 不同按钮触发不同保存逻辑。

这类场景建议使用项目现有的自定义弹窗模式，例如 `MappingRuleEditModal.vue`。

## `EditForm` 支持的字段类型

`EditForm` 内置支持：

| 字段类型 | 渲染组件 |
| --- | --- |
| `text` | `a-input` |
| `email` | `Email` |
| `password` | `a-input-password` |
| `number` | `Number` |
| `decimal` | `Number`，支持 `precision` |
| `radio` | `a-radio-group` |
| `select` | `SelectDS` |
| `select_tree` | `SelectTree` |
| `select_area_tree` | `SelectAreaTree` |
| `select_create` | `SelectCreate` |
| `date_time_select` | 日期时间选择 |
| `date_select` | 日期选择 |
| `datetime_range_select` | 日期时间范围 |
| `date_range_select` | 日期范围 |
| `month_select` | 月份选择 |
| `switch` | `a-switch` |
| `textarea` | `a-textarea` |

本项目通过包装器额外注入了：

| 字段类型 | 渲染组件 |
| --- | --- |
| `customUpload` | `src/components/CustomUpload/index.vue` |

## `SelectDS` 和数据源配置

`SelectDS` 支持本地数据源和 HTTP 数据源。

### 本地数据源

```ts
const statusDatasource = dataSourceManager.createStaticSource([
  { label: '启用', value: true },
  { label: '禁用', value: false },
]);
```

对应配置对象：

```json
{
  "type": "local",
  "multiple": false,
  "data": [
    { "label": "启用", "value": true },
    { "label": "禁用", "value": false }
  ],
  "config": {
    "url": "",
    "parameter": null,
    "method": "get"
  }
}
```

### HTTP 数据源

```ts
const appDatasource = dataSourceManager.createHttpSource(
  {
    url: '/admin/application/list',
    method: 'post',
    parameter: JSON.stringify({ status: true }),
  },
  {
    convert: '{"key":"id","label":"appName","value":"appId"}',
  },
);
```

`convert` 定义后端数据字段和选项字段的映射：

```json
{
  "key": "id",
  "label": "appName",
  "value": "appId"
}
```

如果后端返回：

```json
[
  { "id": 1, "appName": "订单服务", "appId": "order-service" }
]
```

会被转换为：

```json
[
  { "key": "1", "label": "订单服务", "value": "order-service" }
]
```

注意：`SelectDS` 会把选项值统一转成字符串。布尔值会转成 `"1"` 或 `"0"`，数字会转成字符串。这对查询参数和编辑回显有影响，保存前如需布尔值或数字，需要在业务层转换。

## 字段联动最小示例

`FieldRecord.dependencies` 可用于表单字段联动。常见动作包括：

- `setValue`
- `clear`
- `show` / `hide`
- `enable` / `disable`
- `updateOptions`
- `exclude` / `include`
- `custom`

示例：当 `ruleType` 是 `DEFAULT` 时隐藏 `templateParams`，并提交时排除该字段。

```ts
import type { FieldRecord } from '@/types';

const fields: FieldRecord[] = [
  {
    fieldCode: 'ruleType',
    fieldName: '规则类型',
    fieldType: 'select',
    required: true,
    datasource: {
      type: 'local',
      data: [
        { label: '默认值', value: 'DEFAULT' },
        { label: '组合规则', value: 'COMPOSE' },
      ],
      config: { url: '', method: 'get', parameter: null },
    },
  },
  {
    fieldCode: 'templateParams',
    fieldName: '模板参数',
    fieldType: 'textarea',
    required: false,
    dependencies: [
      {
        watchField: 'ruleType',
        action: 'hide',
        condition: (value) => value === 'DEFAULT',
        submissionMode: 'exclude',
        immediate: true,
      },
      {
        watchField: 'ruleType',
        action: 'show',
        condition: (value) => value !== 'DEFAULT',
        submissionMode: 'include',
        immediate: true,
      },
    ],
  },
];
```

联动适合配置化表单；如果页面逻辑已经很复杂，优先把逻辑放在业务组件中，便于调试。

## 自定义字段组件

`QueryForm` 和 `EditForm` 都支持通过 `components` 注入额外字段类型。项目全局包装器已经为 `EditForm` 注入了 `customUpload`，局部页面也可以按需传入。

```vue
<EditForm
  :data="editParam"
  :config="editFormConfig"
  :components="fieldComponents"
/>
```

```ts
import MyEditor from './MyEditor.vue';

const fieldComponents = {
  jsonEditor: {
    component: MyEditor,
    getProps: (field, baseProps) => ({
      ...baseProps,
      placeholder: field.description,
      language: 'json',
    }),
  },
};
```

配置中使用：

```json
{
  "fieldCode": "ruleConfig",
  "fieldName": "规则配置",
  "fieldType": "jsonEditor",
  "required": true
}
```

## 新增模块 Checklist

新增一个标准管理页面时，按这个顺序做：

1. 在 `src/api` 新增资源 API 文件，优先补全查询、VO、保存参数类型。
2. 在 `src/pageconfig` 新增 JSON，配置 `queryForm` 和 `tableConfig`。
3. 在 `src/views` 新增页面目录，使用 `QueryForm + PTable` 组合页面。
4. 需要复杂编辑时，在 `module/` 下写业务弹窗；简单编辑可用 `EditModal + EditForm`。
5. 在 `src/router/modules` 增加路由，并在 `src/router/modules/index.ts` 聚合。
6. 在 `src/locale/zh-CN/router.ts` 和 `src/locale/en-US/router.ts` 补菜单文案。
7. 运行 `pnpm run build` 或至少 `vue-tsc --noEmit --skipLibCheck` 检查类型。

## 常见坑

### `requestSecure` 返回的不是 AxiosResponse

响应拦截器成功时直接返回 `result`，因此业务代码应直接使用：

```ts
const pageData = await page(pageParam.value, queryParam.value);
tableData.value = pageData.records;
```

不要写成：

```ts
const response = await page(...);
tableData.value = response.data.records;
```

### `SelectDS` 会把 value 转成字符串

如果配置了布尔值：

```json
{ "label": "启用", "value": true }
```

组件内部可能把它转成 `"1"`。保存前如果后端需要布尔值，需要手动转换。

### `PTable` 分页可能重复触发查询

`PTable` 分页变化会触发 `update:page`，也会触发 `event(refreshMethod)`。如果父组件两处都调用查询，会重复请求。

### `EditModal` 必须搭配支持 `validateAndSubmit` 的表单组件

默认 `EditModal` 会调用内部表单的 `validateAndSubmit()`。如果传入自定义 `formComponent`，需要暴露同名方法，否则点击确定不会关闭。

### `EditForm` 自提交必须配置 `eventList`

缺少 `submit-save` 或 `submit-update` 时，组件会提示：

```text
未找到提交配置: submit-save
```

### JSON 配置和事件方法名必须一致

配置中的 `method`：

```json
{ "method": "delete", "label": "删除" }
```

必须能在页面事件映射里找到：

```ts
const handleEvent = useEventHandle({
  delete: deleteData,
});
```

否则按钮点击不会有任何效果。

## 参考文件

- `src/main.ts`：请求模块初始化。
- `src/components/index.ts`：全局组件注册和包装。
- `src/views/application-management/application-list/index.vue`：标准列表页示例。
- `src/views/rule-management/mapping-rule-management/index.vue`：带类型和自定义弹窗的列表页示例。
- `src/utils/DataSourceManager.ts`：本项目数据源创建工具。
- `src/hooks/dataSourceFactory.ts`：数据源工厂。
- `/Users/zhouxinlei/IdeaProjects/apollo-user-project/spark/sparkzxl-component-library/packages/ui-components/src/index.ts`：组件库导出入口。
- `/Users/zhouxinlei/IdeaProjects/apollo-user-project/spark/sparkzxl-component-library/packages/shared-types/src/index.ts`：共享类型定义。
