# 组件变更迁移指南

> **📌 文档定位**　类型：迁移指南 · 受众：从模板迁移 / 二次开发者 · 状态：活文档 · 真相源：代码（冲突时以代码为准）

> **文档版本**: v1.0.0
> **更新日期**: 2025-02-10
> **适用项目**: data-gateway-web 及其他使用 `@sparkzxl/ui-components` 的项目

---

## 📋 变更概述

本次更新主要涉及 **EditForm** 和 **EditModal** 组件的增强，新增了完整的**字段联动系统**和**全局配置管理**功能。

### 核心变更

| 组件/模块            | 变更类型 | 说明                                            |
| -------------------- | -------- | ----------------------------------------------- |
| EditForm             | 增强     | 新增 `exclude`/`include` 动作，支持提交数据过滤 |
| EditModal            | 新增     | 基于 EditForm 的模态框组件                      |
| global-data-handlers | 新增     | 全局条件函数、处理器、联动规则配置              |
| FieldDependency      | 扩展     | 新增 `submissionMode` 属性                      |
| FieldRecord          | 扩展     | 新增 `excludedFromSubmit` 属性                  |

---

## 🆕 新功能详解

### 1. 字段提交过滤功能

**场景**: 编辑模式下某些字段不需要提交（如密码字段）

```typescript
// 方式一: 使用 submissionMode
{
  fieldCode: 'password',
  dependencies: [
    {
      ref: 'hideAndExcludeWhenEdit',  // 隐藏并从提交数据中排除
      // 或单独使用
      // action: 'show',
      // submissionMode: 'exclude'  // 仅排除提交
    }
  ]
}

// 方式二: 在 data-config.json 中配置
{
  "fieldCode": "password",
  "dependencies": [
    { "ref": "hideAndExcludeWhenEdit" }
  ]
}
```

### 2. 全局条件函数系统

**位置**: `@sparkzxl/ui-components/config/global-data-handlers`

```typescript
import { conditions } from '@sparkzxl/ui-components';

// 值比较
conditions.equals('active'); // 等于
conditions.gt(18); // 大于
conditions.lt(100); // 小于
conditions.between(18, 65); // 范围

// 字符串匹配
conditions.startsWith('POS-'); // 前缀
conditions.endsWith('@company.com'); // 后缀
conditions.contains('manager'); // 包含
conditions.matches(/^[A-Z]{2}\d{4}$/); // 正则

// 数组判断
conditions.includesAny('admin', 'manager'); // 包含任意一个
conditions.arrayLengthGt(3); // 长度大于

// 逻辑组合
conditions.and(cond1, cond2); // 逻辑与
conditions.or(cond1, cond2); // 逻辑或
conditions.not(cond); // 逻辑非

// 跨字段判断
conditions.dependsOn('status', conditions.equals('active'));
conditions.multipleFields({
  status: conditions.equals('active'),
  level: (v) => ['senior', 'lead'].includes(v),
});
```

### 3. EditModal 组件

**用途**: 快速创建编辑/新增模态框，集成 EditForm 所有功能

#### 基本用法（参考 position-management）

```vue
<template>
  <div>
    <QueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
    <PTable
      :data="tableData"
      :config="tableConfig"
      @event="handleEvent"
    />
    <EditModal
      v-model:visible="editFormVisible"
      :title="editFormTitle"
      :data="editParam"
      :config="editFormConfig"
      @event="handleEvent"
    />
  </div>
</template>

<script setup lang="ts">
  import { ref, onMounted } from 'vue';
  import { resolveDependencies } from './module/data-handlers';
  import dataConfigJson from './module/data-config.json';

  // 模态框状态
  const editFormVisible = ref(false);
  const editFormTitle = ref('新建职位');
  const editParam = ref({});
  const editFormConfig = ref();

  // 在 onMounted 中解析配置（应用联动规则）
  onMounted(() => {
    editFormConfig.value = resolveDependencies(dataConfigJson);
  });

  // 事件处理
  const addData = () => {
    editFormTitle.value = '新建职位';
    editFormVisible.value = true;
  };

  const editData = (row: any) => {
    editFormTitle.value = '修改职位';
    editParam.value = { ...row };  // 复制行数据
    editFormVisible.value = true;
  };

  const closeModal = () => {
    editFormVisible.value = false;
    editParam.value = {};  // 清空数据
  };

  const handleEvent = {
    add: addData,
    edit: editData,
    close: closeModal,
  };
</script>
```

#### 配置文件结构 (data-config.json)

```json
{
  "eventList": [
    {
      "eventType": "load",
      "type": "http",
      "config": {
        "url": "/admin/position/getById",
        "method": "GET"
      }
    },
    {
      "eventType": "submit-save",
      "type": "http",
      "config": {
        "url": "/admin/position/save",
        "method": "POST"
      }
    },
    {
      "eventType": "submit-update",
      "type": "http",
      "config": {
        "url": "/admin/position/update",
        "method": "POST"
      }
    }
  ],
  "fieldList": [
    {
      "fieldCode": "id",
      "fieldName": "主键",
      "fieldType": "text",
      "hidden": true
    },
    {
      "fieldCode": "name",
      "fieldName": "名称",
      "fieldType": "text",
      "required": true
    }
  ]
}
```

#### Props 说明

| 属性    | 类型       | 说明                           |
| ------- | ---------- | ------------------------------ |
| visible | boolean    | 模态框显示状态（v-model 双向绑定） |
| title   | string     | 模态框标题                     |
| data    | object     | 编辑时的数据（新增时为空对象）  |
| config  | FormRecord | 表单配置（需通过 resolveDependencies 解析） |
| event   | string     | 事件类型（add/edit/submit/close） |

#### Events 说明

| 事件名  | 说明           | 回调参数 |
| ------- | -------------- | -------- |
| event   | 通用事件触发   | event: 事件类型, data: 事件数据 |

---

## 📦 包结构变化

### 变更前

```
@sparkzxl/ui-components/
└── components/
    ├── EditForm/
    └── ...
```

### 变更后

```
@sparkzxl/ui-components/
├── components/
│   ├── EditForm/          ✨ 增强
│   └── EditModal/         🆕 新增
└── config/
    └── global-data-handlers.ts  🆕 新增（导出 conditions, handlers, dependencyRules）
```

### 新增导出

```typescript
// 可以从主包导入所有配置
import { conditions, handlers, dependencyRules, resolveDependencies, createConfigLoader } from '@sparkzxl/ui-components';
```

---

## 📥 组件导入规则

### apollo-user-web 项目中的导入方式

apollo-user-web 项目采用了**全局注册 + 依赖注入包装**的方式使用组件。

#### 1. 全局注册（无需导入）

在 `src/main.ts` 中通过 `globalComponents` 全局注册：

```typescript
// src/main.ts
import globalComponents from '@/components';
app.use(globalComponents);
```

**在 .vue 文件中直接使用，无需导入**：

```vue
<template>
  <!-- 直接使用，无需 import -->
  <EditForm :config="formConfig" />
  <EditModal v-model:visible="visible" :config="formConfig" />
  <PTable :columns="columns" :data="data" />
  <QueryForm :config="queryConfig" />
</template>

<script setup lang="ts">
  // 无需导入组件，但可以导入类型
  import type { FormRecord, FieldDependency } from '@sparkzxl/ui-components';
</script>
```

#### 2. 组件包装器（依赖注入）

`src/components/index.ts` 使用 `createDependenciesWrapper` 创建包装组件：

```typescript
// 从组件库导入基础组件和工厂函数
import {
  EditForm as EditFormBase,
  EditModal as EditModalBase,
  QueryForm as QueryFormBase,
  ChunkUpload as ChunkUploadBase,
  createDependenciesWrapper,
} from '@sparkzxl/ui-components';

// 导入项目特定组件
import Upload from './Upload/index.vue';
import UserSelect from './UserSelect/index.vue';
import OrganizationSelect from './OrganizationSelect/index.vue';

// ChunkUpload 包装器（带分片上传配置）
const chunkUploadConfig = {
  checkFileByMd5Url: '/admin/file_chunk/multipart/check',
  initMultiPartFileUrl: '/admin/file_chunk/multipart/init',
  mergeFileByMd5Url: '/admin/file_chunk/multipart/merge',
  abortFileByMd5Url: '/admin/file_chunk/multipart/abort',
};

const ChunkUpload = createDependenciesWrapper({
  component: ChunkUploadBase,
  name: 'ChunkUpload',
  dependencies: { chunkUploadConfig },
});

// EditForm 包装器（注入项目特定组件）
const EditForm = createDependenciesWrapper({
  component: EditFormBase,
  name: 'EditForm',
  dependencies: {
    components: {
      upload: {
        component: Upload,
        getProps: (field: any) => ({
          type: field.fileType,
          accept: field.fileAccept,
          limit: field.fileLimit ?? 1,
        }),
      },
      userSelect: {
        component: UserSelect,
        getProps: (field: any, base: any) => ({
          ...base,
          placeholder: field.description,
        }),
      },
      organizationSelect: {
        component: OrganizationSelect,
        getProps: (field: any, base: any) => ({
          ...base,
          placeholder: field.description,
        }),
      },
      chunkUpload: {
        component: ChunkUpload,
      },
    },
  },
  withSlots: true, // 支持插槽透传
});

// EditModal 包装器（传入包装后的 EditForm）
const EditModal = createDependenciesWrapper({
  component: EditModalBase,
  name: 'EditModal',
  dependencies: {
    formComponent: EditForm, // 使用包装后的 EditForm
  },
  withSlots: true,
});

// 全局注册
export default {
  install(app: App) {
    app.component('EditForm', EditForm);
    app.component('EditModal', EditModal);
    app.component('QueryForm', QueryForm);
    app.component('ChunkUpload', ChunkUpload);
    // ... 其他组件
  },
};
```

**关键说明**：

- `getProps`: 动态获取组件 props，`field` 是字段配置，`base` 是基础配置
- `withSlots: true`: 支持插槽透传（如 EditForm 的自定义插槽）
- `formComponent`: EditModal 使用包装后的 EditForm，自动获得所有依赖注入

#### 3. 配置和工具导入

配置和工具函数需要从 `@sparkzxl/ui-components` 显式导入：

```typescript
// 导入全局配置
import { conditions, handlers, dependencyRules, resolveDependencies, createConfigLoader } from '@sparkzxl/ui-components';

// 导入类型
import type { FormRecord, FieldDependency, FieldRecord } from '@sparkzxl/ui-components';
```

#### 4. 项目结构

```
apollo-user-web/
├── src/
│   ├── main.ts                          # 全局注册 globalComponents
│   └── components/
│       └── index.ts                     # 组件包装器 + 全局注册
│           ├── EditForm (包装版)         # 注入 Upload、UserSelect 等
│           ├── EditModal (包装版)        # 使用包装后的 EditForm
│           ├── QueryForm (包装版)        # 注入 UserSelect 等
│           └── ... (其他组件)
│
└── packages/ui-components/              # 组件库源码
    └── src/
        ├── components/
        │   ├── EditForm/                 # 基础 EditForm 组件
        │   └── EditModal/                # 基础 EditModal 组件
        └── config/
            └── global-data-handlers.ts   # 全局配置导出
```

### data-gateway-web 项目导入方式

data-gateway-web 项目可以选择以下方式：

#### 方式 A: 直接导入（推荐）

```vue
<script setup lang="ts">
  // 直接从组件库导入
  import { EditForm, EditModal } from '@sparkzxl/ui-components';
  import { conditions, resolveDependencies } from '@sparkzxl/ui-components';
</script>

<template>
  <EditForm :config="formConfig" />
  <EditModal v-model:visible="visible" :config="formConfig" />
</template>
```

#### 方式 B: 全局注册（类似 apollo-user-web）

```typescript
// main.ts
import { createApp } from 'vue';
import { EditForm, EditModal, PTable, QueryForm } from '@sparkzxl/ui-components';
import App from './App.vue';

const app = createApp(App);

// 全局注册组件
app.component('EditForm', EditForm);
app.component('EditModal', EditModal);
app.component('PTable', PTable);
app.component('QueryForm', QueryForm);

app.mount('#app');
```

```vue
<!-- 注册后可直接使用，无需导入 -->
<template>
  <EditForm :config="formConfig" />
  <EditModal v-model:visible="visible" :config="formConfig" />
</template>
```

#### 方式 C: 包装器注入（如果有项目特定组件）

```typescript
// components/index.ts
import { createDependenciesWrapper } from '@sparkzxl/ui-components';
import { EditForm as EditFormBase, EditModal as EditModalBase } from '@sparkzxl/ui-components';
import MyCustomUpload from './MyCustomUpload.vue';

// 创建包装器
const EditForm = createDependenciesWrapper({
  component: EditFormBase,
  name: 'EditForm',
  dependencies: {
    components: {
      customUpload: { component: MyCustomUpload },
    },
  },
});

const EditModal = createDependenciesWrapper({
  component: EditModalBase,
  name: 'EditModal',
  dependencies: {
    formComponent: EditForm,
  },
});

export default {
  install(app) {
    app.component('EditForm', EditForm);
    app.component('EditModal', EditModal);
  },
};
```

### 导入规则对比

| 项目             | 组件导入             | 配置导入                  | 类型导入                  |
| ---------------- | -------------------- | ------------------------- | ------------------------- |
| apollo-user-web  | 全局注册（无需导入） | `@sparkzxl/ui-components` | `@sparkzxl/ui-components` |
| data-gateway-web | 按需导入或全局注册   | `@sparkzxl/ui-components` | `@sparkzxl/ui-components` |

---

## 🚀 在 data-gateway-web 中使用

### 步骤 1: 更新依赖版本

```bash
# data-gateway-web 项目中
pnpm update @sparkzxl/ui-components@latest
```

### 步骤 2: 更新组件导入

```typescript
// 如果需要使用 EditModal
import { EditModal } from '@sparkzxl/ui-components';

// 如果需要使用全局配置
import { conditions, handlers, dependencyRules, resolveDependencies, createConfigLoader } from '@sparkzxl/ui-components';
```

### 步骤 3: 创建模块配置

如果需要使用新的配置模式，在模块下创建：

```
src/views/your-module/
└── module/
    ├── data-config.json      # 表单字段配置
    ├── data-handlers.ts      # 联动规则映射
    └── data-handlers-demo.ts # 使用示例（参考）
```

**data-handlers.ts 标准模板**:

```typescript
import {
  conditions as globalConditions,
  handlers as globalHandlers,
  dependencyRules as globalRules,
  resolveDependencies,
} from '@sparkzxl/ui-components';

// 导出全局配置
export const conditions = globalConditions;
export const handlers = globalHandlers;

// 添加模块特定规则（可选）
export const dependencyRules = {
  ...globalRules,
  // yourCustomRule: { ... }
};

export { resolveDependencies, createConfigLoader };
```

### 步骤 4: 使用新的字段联动功能

```vue
<script setup lang="ts">
  import { resolveDependencies } from '@/views/your-module/module/data-handlers';
  import dataConfig from '@/views/your-module/module/data-config.json';

  const formConfig = resolveDependencies(dataConfig);
</script>

<template>
  <EditForm :config="formConfig" />
  <!-- 或使用 EditModal -->
  <EditModal :config="formConfig" />
</template>
```

---

## 🔧 迁移适配方案

### 方案 A: 渐进式迁移（推荐）

**适用场景**: 项目已有大量表单，不想一次性改动

**步骤**:

1. **保持现有代码不变**，新功能按需采用
2. 新增的表单使用 EditModal + 新配置模式
3. 旧表单逐步改造，优先处理有联动需求的表单

**时间线**:
| 阶段 | 工作 | 优先级 |
|-----|------|-------|
| P0 | 更新依赖版本，验证现有功能 | 高 |
| P1 | 新表单使用 EditModal | 高 |
| P2 | 有联动需求的表单迁移 | 中 |
| P3 | 其他表单逐步迁移 | 低 |

### 方案 B: 一次性迁移

**适用场景**: 新项目或准备大版本升级

**步骤**:

1. 更新依赖版本
2. 统一使用 EditModal 替代自定义模态框
3. 将表单配置迁移到 data-config.json
4. 创建 data-handlers.ts 管理联动规则

---

## 📝 迁移检查清单

### 依赖检查

- [ ] `@sparkzxl/ui-components` 版本 >= 1.0.2
- [ ] `@sparkzxl/shared-types` 版本匹配

### 功能验证

- [ ] 现有 EditForm 功能正常
- [ ] 现有表单提交数据结构未变化
- [ ] 新增的 `submissionMode` 属性不影响现有逻辑

### 兼容性测试

- [ ] 编辑模式表单正常
- [ ] 新增模式表单正常
- [ ] 字段联动功能正常（如果使用）
- [ ] 表单验证功能正常

---

## ⚠️ 破坏性变更

### 无破坏性变更

本次更新**完全向后兼容**，现有代码无需修改即可正常使用。

### 新增属性（可选）

```typescript
// FieldDependency 新增属性（可选）
interface FieldDependency {
  submissionMode?: 'include' | 'exclude'; // 新增，默认 'include'
}

// FieldRecord 新增属性（可选）
interface FieldRecord {
  excludedFromSubmit?: boolean; // 新增，默认 false
}
```

---

## 💡 常见问题

### Q1: 现有表单需要修改吗？

**A**: 不需要。本次更新完全向后兼容，现有表单继续正常工作。

### Q2: 如何使用新的字段过滤功能？

**A**: 在 data-config.json 中添加依赖配置：

```json
{
  "fieldCode": "password",
  "dependencies": [{ "ref": "hideAndExcludeWhenEdit" }]
}
```

### Q3: EditModal 和手动用 Modal + EditForm 有什么区别？

**A**: EditModal 是封装好的组件，自动处理：

- 模态框显示/隐藏
- 标题动态显示（新增/编辑）
- 提交/取消事件统一处理
- 自动支持 EditForm 所有功能

### Q4: 全局 conditions 可以直接在 JSON 中使用吗？

**A**: 可以，在 data-config.json 中引用：

```json
{
  "fieldCode": "approver",
  "dependencies": [
    {
      "watchField": "level",
      "action": "show",
      "condition": "conditions.includesAny('senior', 'lead')"
    }
  ]
}
```

注意：需要在 data-handlers.ts 中通过 `resolveDependencies` 解析配置。

### Q5: 如何添加自定义的 handler？

**A**: 在模块的 data-handlers.ts 中扩展：

```typescript
export const handlers = {
  ...globalHandlers,
  myCustomHandler: async (params: any) => {
    // 自定义逻辑
    return [];
  },
};
```

---

## 📚 相关文档

> 以下资源位于本项目派生自的上游 **apollo-user-web** monorepo（`@sparkzxl/ui-components` 源码仓），不在本仓库内，需到该仓库查阅对应路径。

- `EditForm` 组件说明：`packages/ui-components/src/components/EditForm/README.md`
- 字段联动示例：`packages/ui-components/src/components/EditForm/dependency-example.ts`
- 使用示例 Demo：`src/views/user-management/position-management/module/data-handlers-demo.ts`（上游模板示例，本仓库无对应视图）

---

## 🔄 版本历史

| 版本   | 日期       | 变更说明                               |
| ------ | ---------- | -------------------------------------- |
| v1.0.0 | 2025-02-10 | 初始版本，新增字段联动系统和 EditModal |

---

## 📞 技术支持

如有迁移问题，请联系：

- 查看上游 **apollo-user-web** 项目中的示例代码
- 参考上游 apollo-user-web 中 `src/views/user-management/position-management/` 模块的完整实现（本仓库无该视图）
