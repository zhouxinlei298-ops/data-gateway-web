# Data Gateway 管理前端

> **📌 文档定位**　类型：总览导航（前端）· 受众：全体开发者 · 状态：活文档 · 真相源：代码（冲突时以代码为准）
> 前端文档索引见 [`docs/README.md`](./docs/README.md)。

**数据网关**一体化平台的管理控制台前端，基于 [Vue 3](https://vuejs.org/) + [Vite](https://vitejs.dev/) + [Arco Design](https://arco.design/vue) 构建，提供应用、接口、任务、规则等可视化配置与管理能力。

> 本目录为前端工程。后端服务端位于平级的 [`../data-gateway/`](../data-gateway/README.md)；仓库整体架构见 [`../README.md`](../README.md)。

## 项目来源

本项目基于开源脚手架 [vue-admin-arco](https://github.com/chuzhixin/vue-admin-arco)（Arco Design 驱动的 Vue 3 后台模板）二次开发而来，UI 组件由字节跳动 [Arco Design](https://arco.design/vue/docs/start) 强力驱动。在此向原作者与 Arco Design 团队致谢。

## 技术栈

| 类别        | 技术                                                                 |
| ----------- | -------------------------------------------------------------------- |
| 框架        | Vue 3.5.13                                                           |
| 构建工具    | Vite 5.4.14                                                          |
| 语言        | TypeScript 5.7.3                                                     |
| UI 组件库   | Arco Design Vue 2.56.3                                               |
| 状态管理    | Pinia 2.1.7                                                          |
| 路由        | Vue Router 4                                                         |
| HTTP 客户端 | axios 1.13.6                                                         |
| 图表        | ECharts 5.4.2 + vue-echarts 6.7.3                                    |
| 国际化      | vue-i18n 11.2.8                                                      |
| 代码编辑器  | vue3-ace-editor 2.2.4                                                |
| 业务组件    | `@sparkzxl/ui-components`、`@sparkzxl/shared-types`（私有 registry） |

## 功能模块

主要管理页面位于 `src/views/`：

| 模块       | 目录                               | 说明                              |
| ---------- | ---------------------------------- | --------------------------------- |
| 应用管理   | `application-management`           | 租户应用（appId / appSecret）配置 |
| 接口管理   | `interface-management`             | API 定义与字段映射配置            |
| 任务管理   | `task-management`                  | 转换任务编排与监控                |
| 规则管理   | `rule-management`                  | 数据处理规则配置                  |
| 系统管理   | `system-management`                | 用户、字典、租户等系统配置        |
| 数据可视化 | `visualization`                    | 数据可视化看板                    |
| 仪表盘     | `dashboard`                        | 综合仪表盘                        |
| 用户管理   | `user` / `profile`                 | 用户与个人中心                    |
| 其他       | `login` / `exception` / `redirect` | 登录、异常页、重定向              |

## 目录结构

```text
data-gateway-web/
├── src/
│   ├── api/          # 后端接口定义（axios 封装）
│   ├── assets/       # 静态资源
│   ├── components/   # 公共组件
│   ├── config/       # 应用配置
│   ├── directive/    # 自定义指令
│   ├── hooks/        # 组合式函数
│   ├── layout/       # 布局组件
│   ├── locale/       # 国际化资源
│   ├── mock/         # API 模拟数据
│   ├── pageconfig/   # 页面配置
│   ├── router/       # 路由配置
│   ├── store/        # Pinia 状态管理
│   ├── types/        # TypeScript 类型定义
│   ├── utils/        # 工具函数
│   ├── views/        # 页面视图（见上表）
│   ├── App.vue       # 根组件
│   └── main.ts       # 应用入口
├── config/           # Vite 构建配置（dev / prod / optimize）
├── landing/          # 落地页入口页（站点访问 /landing/），源码在 src/views/landing/
├── public/           # 公共静态资源
├── scripts/          # 辅助脚本
├── Dockerfile        # 容器构建（多阶段 node → nginx）
├── docker-compose.yaml
├── default.conf.template   # nginx 配置模板
├── Jenkinsfile       # CI 流水线
├── build.sh          # 构建脚本
└── package.json
```

## 环境要求

- **Node.js**：20.14.0（与 Dockerfile 基础镜像一致）
- **包管理器**：pnpm（Dockerfile 中使用 pnpm 10.24.0）
- **私有 registry**：项目 `.npmrc` 已将 `@sparkzxl/*` 指向 [Nexus local-npm](http://t.cngongbao.com:10003/repository/local-npm/)，后续发布包统一从该仓库安装；公共依赖使用 `registry.npmmirror.com`。认证信息只放用户级 `~/.npmrc` 或 CI secret，禁止写入项目配置（参见 `.npmrc.example`）。
- **共享包版本**：`@sparkzxl/shared-types`、`@sparkzxl/ui-components` 和 `@sparkzxl/design-tokens` 统一使用 `2.0.1`。

## 开发与构建

```bash
# 安装依赖（仓库地址已配置，需内网/VPN 可达）
pnpm install

# 本地开发（默认端口 5174）
pnpm run dev

# 生产构建（先 vue-tsc 类型检查，再 vite 打包，输出到 dist/）
pnpm run build

# 普通构建（跳过类型检查的打包配置）
pnpm run build:normal

# 只构建落地页到 dist/landing/（需先有一次管理后台构建提供公共文件）
pnpm run build:landing

# 代码检查与自动修复
pnpm run lint:eslint

# 全量门禁：组件契约脚本 + ESLint（不自动修改）
pnpm run lint:check
```

> `pnpm run build` 会先执行 `vue-tsc --noEmit --skipLibCheck` 做整库类型检查，类型错误会导致构建失败。

## 落地页

落地页 `/landing/` 是同仓的独立入口：入口页 `landing/index.html`，源码 `src/views/landing/`，由 `config/vite.config.landing.mts` 单独构建到 `dist/landing/`。它不并入管理后台的入口和 vendor 块，管理后台的产物不变；`pnpm run build` 依次产出两者，现有 Nginx 规则（`try_files $uri $uri/ /index.html`）即可访问 `/landing/`。

- 页面只用一个应用窗口组件（`src/views/landing/module/AppWindow.vue`），各板块切换它的视图；窗口里的数据是演示用的示例，右上角标注「示例」。
- 主色、文字色取自 `src/assets/style/sp-palette.less`（见 `src/views/landing/tokens.less`），落地页源码里不写主色字面量。
- 界面样式库、图标与字体的静态文件在 `public/assets/` 与 `public/landing/`，由管理后台那次构建拷贝到站点根；只跑 `pnpm run build:landing` 不会拷贝公共文件，新增 `public/` 下的文件后要跑完整构建。
- 关系图的内容与工作区文档库里的 archify 架构图同源：`docs/data-gateway/process/landing-exchange-overview.html`。

## 环境变量

通过 Vite 环境文件配置（`.env.development` / `.env.production`）：

| 变量                | 开发默认值              | 说明                                                                                                   |
| ------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------ |
| `VITE_APP_TITLE`    | `数据网关`              | 应用标题                                                                                               |
| `VITE_APP_PORT`     | `5174`                  | 开发服务器端口                                                                                         |
| `VITE_APP_BASE_API` | `/api`                  | 接口请求前缀（开发时由 Vite 代理）                                                                     |
| `VITE_APP_BASE_URL` | `http://127.0.0.1:8090` | 开发代理目标，`config/vite.config.dev.mts` 读取该值；未设置时回落到 `http://127.0.0.1:8090` |
| `VITE_OUT_DIR`      | `dict`                  | 构建输出目录                                                                                           |

## 前后端联调

开发环境下，前端所有以 `VITE_APP_BASE_API`（默认 `/api`）开头的请求，会被 Vite 开发服务器代理到后端地址，并移除 `/api` 前缀。

```text
浏览器 → Vite Dev Server (5174) → 代理 /api（去前缀）→ `VITE_APP_BASE_URL`（默认 http://127.0.0.1:8090）
```

> 开发代理 target 读取 `.env.development` 的 `VITE_APP_BASE_URL`；未设置时回落到后端默认端口 `8090`。联调其他环境时改该变量即可，不必改 Vite 配置。

## Docker 部署

采用多阶段构建：`node:20.14.0-alpine` 阶段安装依赖并打包，产物拷贝至 `nginx:stable` 镜像托管。

```bash
# 构建镜像
docker build -t data-gateway-web:latest .

# 通过 docker-compose 启动（映射 8080:80）
docker-compose up -d
```

- 容器内 Nginx 监听 **80** 端口，`docker-compose.yaml` 默认映射为宿主机 **8080**。
- 运行时通过环境变量 `PROXY_PASS_URL` 指定后端 / 网关的反向代理目标（在 `default.conf.template` 中注入到 nginx 配置）。

## 开发规范

- **代码风格**：ESLint 8 + Prettier 3 + Stylelint（样式）
- **Git 钩子**：husky + lint-staged，提交前自动格式化与检查
- **提交信息**：commitlint + `@commitlint/config-conventional`（遵循 Conventional Commits）

## 相关文档

- 前端文档索引：[`docs/README.md`](./docs/README.md)
- 组件使用：[`docs/operations/ui-components-usage.md`](./docs/operations/ui-components-usage.md)
- 映射规则模板契约：[`docs/contract/server-mapping-rule-template-contract.md`](./docs/contract/server-mapping-rule-template-contract.md)
- 迁移指南：[`docs/migration/migration-guide.md`](./docs/migration/migration-guide.md)
- 后端服务端：[`../data-gateway/`](../data-gateway/README.md)
- 仓库总览：[`../README.md`](../README.md)

## 短信管理

系统管理 → 短信管理包含配置、模板、租户挂载和只读发送记录。页面沿用当前 `SpQueryForm` / `SpTable` / `SpEditModal` 与 JSON pageconfig 模式。

腾讯云 `sdkAppId` 是厂商 SmsSdkAppId；业务 `appId` 仅在发送时解析租户。模板业务编码通过后端 `SmsTemplateEnum` 选项接口获取，厂商模板 ID 和内容由模板管理维护。编辑配置时 Secret 不回填，留空表示保留。租户挂载必须显式选择租户与配置，已有挂载不可改变所属租户。发送记录仅支持查询、详情及 CSV 导出。

菜单限 admin 角色；服务端访问控制仍是权限边界。导出可能包含手机号、短信内容与模板参数。新增前端不提供短信试发操作。

配置、模板和挂载支持启用状态筛选，挂载另外支持默认状态筛选；租户筛选显式传入目标 `tenantId`。编辑仅加载一次详情，提交排除脱敏密钥标记、审计信息及版本等只读字段。查询失败会清空旧数据；删除当前页最后一条后自动回到有效页码。

## 服务端租户上下文

当前租户由后端按登录 token 维护，登录默认 `master`。前端进入管理路由前调用 `GET /oauth/context-tenant`，不从本地存储或默认 Header 恢复租户；旧版缺少租户字段的会话需重新登录。

两个租户切换入口统一调用 `POST /oauth/change-tenant`（请求体 `tenantId`），成功后重载页面并通过不包含身份或租户内容的 storage 事件通知其他同源标签页。失败保持原展示上下文。localStorage 禁用时不影响当前页成功切换，但无法保证其他标签页立即收到通知。

应用在 HTTP 客户端最终请求钩子删除自动注入的租户 Header；不要恢复 `tenantManager.setTenantId` 或全局租户 Header。接口中的显式跨租户资源参数仍可保留。租户 ID 可被展示、选择，不作为秘密或权限凭据。

隔离行为测试（不连接浏览器、登录服务或业务数据库）：

```bash
node scripts/check-tenant-context.mjs
```

真实登录后的管理页面操作、网络请求头及多标签页切换仍需浏览器联调验收。

## pageconfig 契约校验（@sparkzxl/shared-types/validate）

- `pnpm check:pageconfig-schema` 已改为调用共享校验器 `@sparkzxl/shared-types/validate`：扫描 `src/pageconfig/**/*.json`、`**/data-config.json`、`**/data-config*.json`、`**/*-data-config.json`，按根形态自动区分页面配置与编辑表单配置。
- 宿主扩展字段类型：当前无；新增时由 `scripts/check-pageconfig-schema.mjs` 的 `EXTRA_FIELD_TYPES` 追加。
  共享内置类型来自 `FORM_FIELD_TYPES`（21 项 + `upload` / `chunkUpload`），表格列类型独立使用 `TABLE_FIELD_TYPES`。
- 默认排除 `src/pageconfig/field-mapping.json`（`requestTableConfig` / `responseTableConfig` 变体文件，不是页面配置实例）；这是共享校验器的 `DEFAULT_CONFIG_EXCLUDES`。
- 共享校验器对所有对象 `additionalProperties: false`；确实需要宿主扩展属性时使用 `x-` 前缀（任一嵌套对象均放行）。`method` 小写只提示“建议统一大写”，不阻断构建。
- 宿主特有规则仍保留在本仓脚本：`button.type` 为 `secondary` / `outline` 判失败；旧 `type`、未登记的自定义 `eventType` 记警告。
- `pnpm run build` 现在先执行 `pnpm check:pageconfig-schema` 再执行 `vue-tsc` 与 `vite build`；新配置 key 拼写错误会带 JSON Pointer 路径报错并阻断构建。
- 接入方式示例、`extraFieldTypes` / `extraTableFieldTypes` / `collectConfigFiles` 说明见组件库 `spark/sparkzxl-component-library/packages/shared-types/README.md`。
