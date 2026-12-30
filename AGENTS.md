# AGENTS.md

> **📌 文档定位**　类型：AI 协作指南（前端）· 受众：AI 编码助手与维护者 · 状态：活文档 · 真相源：代码（冲突时以代码为准）

本文档为代码代理和维护者提供在本仓库中安全工作的项目级上下文。

## 项目概览

`data-gateway-web` 是“数据网关”的 Vue 3 后台管理前端。项目基于 `vue-admin-arco` 改造，主要技术栈包括：

- Vue 3 + Vite + TypeScript
- Arco Design Vue
- Pinia
- Vue Router
- `@sparkzxl/ui-components`
- `@sparkzxl/shared-types`

本仓库更偏业务壳层：路由、页面、页面配置、API 封装、布局和项目特定组件。大量可复用 UI、请求封装和共享类型位于相邻包源码中：

- `/Users/zhouxinlei/IdeaProjects/apollo-user-project/spark/sparkzxl-component-library/packages/ui-components`
- `/Users/zhouxinlei/IdeaProjects/apollo-user-project/spark/sparkzxl-component-library/packages/shared-types`

共享组件和类型在本项目中的详细用法见 `docs/operations/ui-components-usage.md`。

## 常用命令

默认使用 `pnpm`，除非有明确理由切换包管理器。

```bash
pnpm install
pnpm run dev
pnpm run build
pnpm run build:normal
pnpm run lint:eslint
```

重要脚本说明：

- `pnpm run dev`：使用 `config/vite.config.dev.mts` 启动 Vite 开发服务。
- `pnpm run build`：先执行 `vue-tsc --noEmit --skipLibCheck`，再执行优化版 Vite 构建。
- `pnpm run build:normal`：使用生产配置执行普通 Vite 构建。
- `pnpm run lint:eslint`：修复 `src` 和 `mock` 下的 ESLint 问题。

## 运行时与代理

`src/main.ts` 会初始化来自 `@sparkzxl/ui-components` 的 `httpClient`。

开发环境：

- `.env.development` 设置 `VITE_APP_BASE_API=/api`。
- `config/vite.config.dev.mts` 将 `/api` 代理到 `http://127.0.0.1:8090`，并移除 `/api` 前缀。

生产环境：

- Docker 将前端构建为 `dist` 静态资源。
- Nginx 托管前端页面，并通过 `default.conf.template` 代理 `/api`。

## 本地联调环境

- 功能开发与联调一律以本地环境契约启动：前端 `pnpm dev`（固定端口 `5174`，取 `src/config/setting.config.ts` 的 `devPort`；`.env.development` 已指向组件库源码，同样走源码联调）↔ 配套后端 `data-gateway` data-gateway-server（`8090`，JDK 21）；代理目标取自 `.env.development` 的 `VITE_APP_BASE_URL`（当前 `http://127.0.0.1:8090`）。`3000` 留给 SUW 前端，本项目不再占用（2026-12-21 确认）。
- 启动命令、端口口径与健康检查见 [LOCAL_DEV_ENVIRONMENT.md](LOCAL_DEV_ENVIRONMENT.md)（随仓库演进，命令以该文件为准）。

## 目录结构

```text
src/main.ts                         应用启动入口
src/router                          Vue Router 配置和路由模块
src/store                           Pinia 状态管理
src/layout                          后台布局壳
src/views                           业务页面
src/api                             后端资源接口封装
src/pageconfig                      QueryForm 和 PTable 的 JSON 配置
src/components                      项目组件和全局组件注册
src/hooks                           项目内组合式函数和工具
src/types                           项目类型和共享类型导出
src/locale                          国际化文本，包括菜单文案
config                              Vite 配置和插件
docs                                项目开发文档
```

## 标准业务模块模式

大多数管理页面遵循下面的四件套结构：

```text
src/api/example.ts
src/pageconfig/example.json
src/router/modules/example.ts
src/views/example-management/example-list/index.vue
```

职责划分：

- `api/*.ts`：封装后端接口，建议补充 TypeScript 类型。
- `pageconfig/*.json`：描述查询表单字段、表格列、顶部按钮和行操作按钮。
- `views/**/index.vue`：维护页面状态、分页、loading、弹窗显隐和事件映射。
- `router/modules/*.ts`：注册路由和菜单。

新增标准管理页面时，建议按下面顺序处理：

1. 在 `src/api` 新增资源 API 文件。
2. 在 `src/pageconfig` 新增页面 JSON 配置。
3. 在 `src/views` 新增页面目录和页面组件。
4. 在 `src/router/modules` 新增或更新路由模块。
5. 如果是新的一级路由组，更新 `src/router/modules/index.ts`。
6. 在 `src/locale/zh-CN/router.ts` 和 `src/locale/en-US/router.ts` 补充菜单文案。
7. 条件允许时运行 `pnpm run build`。

## 组件与页面配置

项目在 `src/components/index.ts` 中全局注册共享组件。

常用组件：

- `QueryForm`：根据 `FormRecord` 渲染查询表单。
- `PTable`：根据 `TableRecord` 渲染表格。
- `EditForm`：根据 `FormRecord` 渲染编辑表单。
- `EditModal`：包裹 `EditForm` 的弹窗组件。
- `SelectDS`：支持本地数据源和 HTTP 数据源的选择器。
- `Breadcrumb`、`SvgIcon`、`Chart`、`AceEditor`、上传组件等。

本项目推荐的列表页写法：

```vue
<QueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
<PTable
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

使用 `useEventHandle` 将 JSON 配置里的 `method` 映射为页面方法：

```ts
const handleEvent = useEventHandle({
  add: addData,
  edit: editData,
  delete: deleteData,
  search,
});
```

JSON 按钮配置里的 `method` 必须能在事件映射中找到同名 key。

## API 封装规则

优先编写带类型的 API 封装：

```ts
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

export function page(pageParam: PageParam, queryParam: ExampleQuery) {
  return httpClient.post<PageRecord<ExampleVO>>({
    url: '/admin/example/page',
    params: pageParam,
    data: queryParam,
  });
}
```

`httpClient` 成功时会直接返回后端响应中的 `result`，不要把成功响应当成 `AxiosResponse`。

正确写法：

```ts
const pageData = await page(pageParam.value, queryParam.value);
tableData.value = pageData.records;
```

不要写成：

```ts
const response = await page(pageParam.value, queryParam.value);
tableData.value = response.data.records;
```

## 数据源规则

构造可复用字段数据源时，优先使用 `src/utils/DataSourceManager.ts` 和 `src/hooks/dataSourceFactory.ts`。

本地数据源：

```ts
dataSourceManager.createStaticSource([
  { label: '启用', value: true },
  { label: '禁用', value: false },
]);
```

HTTP 数据源：

```ts
dataSourceManager.createHttpSource(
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

`SelectDS` 会把选项值标准化为字符串。如果后端需要布尔值或数字，提交前需要在业务层转换。

## 编辑准则

- 改动范围尽量收敛到当前需求涉及的模块。
- 不要重写无关格式。
- 不要删除现有生成的 `.js` 或 `.js.map` 文件，除非用户明确要求。
- 工作区可能已有用户改动。不要回滚、覆盖或清理不是自己产生的改动。
- 优先沿用已有模式，不要轻易引入新抽象。
- 新增 API 文件时尽量补充 TypeScript 类型。
- 保持页面 JSON 中的 `method` 与页面事件处理函数一致。
- 保持路由 `meta.locale` 与 `src/locale` 中的菜单文案一致。

## 已知架构注意点

- `src/router/index.ts` 负责 token 检查、用户信息加载、路由权限判断和登录重定向。
- `src/store/modules/user/index.ts` 通过 `@sparkzxl/ui-components` 管理 token、登录/退出和用户信息持久化。
- `src/hooks/permission.ts` 当前角色判断偏宽松，因为 `filter()` 返回空数组时仍为 truthy。如果要实现严格 RBAC，需要优先修正这里。
- `src/mock/index.ts` 引用了模板 mock 模块；mock 不是当前核心业务链路的一部分。
- `src` 中同时存在 `.ts`、`.js` 和 `.js.map` 文件。处理时要谨慎，避免无关清理。

## 验证建议

代码改动优先运行：

```bash
pnpm run build
```

如果只是文档改动，至少确认文件存在、标题结构可读、引用路径有效。若文档中的示例面向复制粘贴使用，应对照项目现有写法检查字段名、事件名和类型是否一致。

## 结构规则模板约定

- **类型清单不写死**：模板类型、配置项、卡片文案与字段名候选全部来自 `/admin/schema-rule-template/skeleton/list`，配置表单由 `SkeletonSlotForm.vue` 按声明渲染；骨架新增配置项时前端不改代码。
- **使用端只选模板**：资源新增、资源编辑与任务表单三处下拉取值为模板编码字符串，不用数值 ID（防雪花 ID 丢精度）；不提供规则 JSON 输入控件。
- **约束态要在界面上说清**：内置模板与被依赖模板的停用开关禁用并说明原因；被依赖模板编辑时槽位只读并指引「复制 → 切换引用 → 停用」。
- **界面用业务语言**：不出现 `x-role`、`datasource`、`REQUEST_DATA` 等协议词，只读的生成内容除外。
## 相关文档

- `docs/operations/ui-components-usage.md`：本项目中共享组件和共享类型的详细用法。
- `README.md`：上游模板和项目基础介绍。
- `docs/migration/migration-guide.md`：迁移说明。
- `docs/implementation-plans/20261128-registry-alignment-plan.md`：组件注册表对齐 spark-user-web 做法（`SpA*` 改由组件库解析）实施方案，已实施（2026-11-29）。

## 列表页高度契约（分页防溢出）

**症状背景**：pageLayout 的 Card 固定 `height: 100%`，页面内容超出 Card 可视高度时会画出卡片表面，表格分页器被顶出视口（2026-12-19 曾全站修复，勿回退）。

**标准配方**：高度一律走 flex 链，**禁止** `calc(100vh - ...)` 视口公式（navbar 为 `position: fixed` 不占流内空间，该公式无法感知 tabBar / footer / Card 头 / 内容区 padding）：

1. 全局工具类由组件库 `utilities.less` 段提供（`dist/utilities.css`，聚合进 `dist/style.css`；宿主从样式入口引入，`src/index.ts` 不再注入样式）；项目侧**不重复声明**，dev 走 `VITE_LINK_COMPONENTS` 源码联调、生产依赖组件库发版：
   - 页面根挂 `.page-fill`（列容器，填满父级剩余高度）；
   - 固定区（`SpQueryForm`、Alert、提示条等）挂 `.page-fixed`；
   - 表格宿主 div 挂 `.page-table-host`（吃剩余高度，作为测量宿主）。
2. `src/layout/page-layout.vue` 只把 Card body 约束为 flex 列容器（`display: flex; flex: 1; min-height: 0`），**不要**在布局里用 `:deep(.ant-card-body) > *` 之类的后代选择器强制子元素填满——`.ant-card-body` 是 AntDV 通用类，该写法会波及页面内嵌套 Card（MetaCard 等）的 body，把内容塌缩掉（2026-12-19 曾把「新建租户」卡片压成 0 高）。页面根的填满职责由 `.page-fill` 承担。
3. `PTable`/`SpTable` 是**多根组件、无根类名**，`:deep(.sp-table)` / `:deep(.sp-query-form)` 类选择器无效（QueryForm 根类实际是 `.query-form`）——表格必须外包宿主 div 并传 `auto-height="container"`，由组件实测宿主底边计算表体内滚高度。
4. 组件库 `PTable` 的 `useAutoHeight`：宿主有确定高度但剩余空间不足 120px 时 clamp 到最小体高继续内滚，仅完全无法测量才回退窗口公式。该逻辑在 sparkzxl-component-library 仓库，生产构建生效需组件库发版（三包版本一致约定）。

**SmsManagementPage 职责**：仅服务短信中心三个 tab（`configs` / `templates` / `tenant-mounts`）。发送记录是独立页面 `src/views/sms-record-management/index.vue`，不要跨模块复用该组件（曾因复用导致布局契约互相穿透）。

## Scoped 样式禁用裸元素选择器（防图标错位）

**坑**：`header` / 工具区里写 `.xxx-head span`、`.xxx-toolbar i` 这类裸元素选择器，会误伤区域内按钮的图标——slot 内容编译于父组件、带本页 `data-v`，且 `SpIcon`/图标渲染为 `.anticon` span。`.vm-main__head span { display: block; line-height: 18px }` 曾把按钮内 `.anticon`（官方样式 `inline-flex; line-height: 0`）覆盖成块级 + 继承行高，inline svg 按基线排布，图标中心下沉约 2px（值映射管理「规则管理」按钮，2026-12-19 修复）。

**规则**：装饰性排版选择器必须限定直接子代（`.xxx-head > div > span`）或给目标元素加专门类；不要用裸元素选择器覆盖区域内的通用元素。

## 查询表单默认收起

- 框架侧约定（组件库 `QueryForm.persistCollapsed` 默认 `false`，2026-12-19 起）：查询表单每次进入页面默认收起，点「展开」仅当前会话有效，刷新/切页后恢复收起；不写任何 localStorage。页面**不需要**传 `:persist-collapsed`，个别页面确需记忆偏好时才显式传 `true`。
- 弹窗/抽屉内嵌的子查询表单（字段 ≤ 3 个，本就无折叠按钮）无感，无需任何配置。
- 字段数 ≤ 每行列数（宽屏最多 3 列，日期范围字段降为 2 列）时组件不渲染折叠按钮，属预期行为。
- 该默认值变更随组件库发版生效（与 `PTable useAutoHeight` 修复同批发版）；发版前生产构建仍按旧默认（记忆偏好）。

## EditModal / EditForm 编辑回填防坑

**Bug 模式**：将列表/树行对象直接赋给 EditModal 的 `data` prop（`editParam.value = row`），第一次编辑正常，第二次表单不回填。

**根因**：`EditModal`（`@sparkzxl/ui-components`）只 `watch(props.visible)`，不 `watch(props.data)`。`EditForm` 内部 `formModel` 的初始化依赖 `props.data` 的引用变化。如果传入同一引用，`formModel` 不会重建，表单停留在上次编辑后的状态。

**规则**：所有传给 `EditModal` / `EditForm` 的编辑数据，赋值时必须浅拷贝：

```ts
// 正确
editParam.value = { ...row };

// 错误（引用污染）
editParam.value = row;
```

只读详情（如 `ApiDetail`）和删除确认弹框不受影响，但建议统一浅拷贝以避免后续误改为可编辑场景时引入 bug。

## @sparkzxl 三包依赖约定

- `@sparkzxl/design-tokens` / `shared-types` / `ui-components` 三包由
  sparkzxl-component-library 统一发版，**版本号必须保持一致**（当前 `2.2.1`），
  使用精确版本，升级时三包同步修改 `dependencies` 并重新 install。
- 开发期源码联调：`.env.development` 的 `VITE_LINK_COMPONENTS` 指向组件库仓库
  （或 `pnpm run dev:link`）；生产构建不受该变量影响，始终消费发布版。
  组件库改动发布新版后建议移除该变量，保持 dev 与构建同源。
- 组件库发版约定详见 sparkzxl-component-library 仓库 `AGENTS.md` / `README.md`。
