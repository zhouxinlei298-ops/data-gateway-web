# data-gateway-web 组件注册表对齐实施方案（v2）

> 状态：评审已收敛、用户已确认（2026-11-29），待实施。
> 基线：`master@90f70c0`。v2 依据代码调查重写，取代 v1。
> 目标：`SpA*` 组件的提供方式从「应用自己维护一份契约文件加全局注册」改为「由组件库解析」，与 spark-user-web 一致。与 apollo-user-web 的迁移互不依赖，但先做它——两者用同一套构建配置，在这里先验证。

## 1. 已核实的前提

- **库版本不用升。** 本仓安装的 `@sparkzxl/ui-components` 2.0.2 已导出全部 84 个 `SpA*`，与 2.0.3 相同。
- **契约文件里的 55 个名字，46 个与库同名**（874 处标签），解析器可以自动接管。另有 `SpATabs`、`SpAPopconfirm` 不在契约文件里，现在就是靠库的全局注册在用，解析器接管后同样安全。
- **9 个名字库里没有**：

| 名字 | 使用 | 处置 |
| --- | --- | --- |
| `SpAAlert` | 6 处，5 个文件 | 改 `SpAlert`，逐处改写（见 §2.5） |
| `SpAList`、`SpAListItem`、`SpAListItemMeta` | 2 个文件共 12 处 | 改 `SpList` 系列，逐处改写并目检 |
| `SpACarousel`、`SpACarouselItem` | 1 个文件各 1 处 | 用 antdv-next 的 `Carousel` 显式导入 |
| `SpAImagePreview` | 1 处 | 保留为应用本地组件（antdv-next 1.5.6 没有图片预览组件） |
| `SpAAvatarGroup`、`SpATabPane` | 0 处 | 随契约文件删除 |

- **全局注册改按需解析是安全的。** 应用代码里没有用字符串引用组件名的地方；三处 `:is` 传的都是组件对象。
- **阻断项：构建会直接失败。** 本仓 `package.json` 没有 `"type": "module"`，`.ts` 的 vite 配置按 CommonJS 加载；而 `unplugin-vue-components` 32、`unplugin-auto-import` 21、`@antdv-next/auto-import-resolver` 1.2 只提供 `.mjs` 入口，`require` 不了。不改配置文件格式，开发、两个构建命令全部在加载配置时报错。
- **两个改名不是机械的。** `SpAlert` 把默认插槽当标题用、图标默认显示；antdv 的 Alert 根本不渲染默认插槽。所以现在 6 处 `SpAAlert` 里有 4 处内容其实是丢的，直接改名内容会变成标题。库的 `SpList` 系列会多渲染几块内容并换类名，`custom.less` 里一段样式会失效。
- **过期的 `.js` 孪生文件。** 本地 `src` 下每个 `.ts` 都有一个过期的、已被忽略的 `.js` 副本。被删的契约文件也会留下一个 `.js` 副本，残留的引用会静默解析到它上面。
- **本地开发默认是 link 模式。** `.env.development` 设置了 `VITE_LINK_COMPONENTS`，`pnpm dev` 跑的是组件库源码，构建用的是安装的 2.0.2。
- **现有的 `lint:check` 全绿**：0 个错误，25 个警告（2026-11-29 实跑）。

## 2. 改动清单

### 2.1 依赖（`package.json`）

| 包 | 现状 | 目标 |
| --- | --- | --- |
| `@antdv-next/auto-import-resolver` | 未安装 | `^1.2.0` |
| `unplugin-auto-import` | `^0.17.6` | `^21.1.0` |
| `unplugin-vue-components` | `^0.25.2` | `^32.1.0` |

`@sparkzxl/*` 不动。重新生成锁文件。

### 2.2 vite 配置改成 `.mts`

`config/` 下的 `vite.config.base.ts`、`vite.config.dev.ts`、`vite.config.prod.ts`、`vite.config.optimize.ts` 四个文件，照 spark-user-web 改成 `.mts`，路径写法换成 `dirname(fileURLToPath(import.meta.url))`。连带修改：

- `package.json` 的 `dev`、`dev:restart`、`build`、`build:normal` 四个脚本；
- `dev` 与 `prod` 对 `./vite.config.base` 的引用；
- 文档里的路径：`README.md`、`docs/operations/ui-components-usage.md`、`AGENTS.md`。

不要用 `"type": "module"`，那会把根目录的 `.js` 配置文件全部翻成 ESM。

### 2.3 解析器

- 去掉 `spComponentResolver` 里对 `SpA` 前缀的跳过（`base` 与 `optimize` 两处）。
- `Components()` 的解析器改为 `[spComponentResolver, antdvNextResolver()]`。`AntdvNextResolver` 的 `exclude` 要排除 `Object.prototype` 上的属性名，写法与注释照 spark-user-web。
- `AutoImport` 的解析器保持为空：这个解析器只处理组件，挂上去是空操作；`message` 等本来就要显式从 antdv-next 导入。
- `AutoImport.eslintrc.enabled` 保持 `false`，入库的 `.eslintrc-auto-import.json` 是静态维护的。

### 2.4 删除契约与类型

- 删除 `src/components/registry/antdv-next-contracts.ts` 与 `src/types/antdv-next-components.d.ts`。
- 同一次改动里删掉 `src/components/index.ts` 对它们的两处引用。
- **保留** `src/components/index.ts` 里的 `spaComponents: librarySpaComponents`：组件库自己编译后的模板按名字找 41 个 `SpA*` 组件，靠的就是这一项。
- 保留 `resolve.extensions: ['.ts', '.js']` 的顺序，它让 `.ts` 源码优先于过期的 `.js` 副本。

### 2.5 逐处改名

- **`SpAAlert` → `SpAlert`**（`global-setting`、`tenant-setting`、`SmsManagementPage`、`tenant-signature-management`、`WorkflowConfigModal` 两处）：文案放进 `title`，需要正文的同时用 `#description`。`WorkflowConfigModal` 里原来带 `title` 属性的两处，直接改名会丢掉标题，要显式处理。顺带把现在丢失内容的 4 处修好。
- **`SpAList*` → `SpList*`**（`message-box/list.vue`、`user/setting/components/security-settings.vue`）：改完后 `#extra` 与 `#footer` 会开始渲染，清理 `src/assets/style/custom.less` 里针对旧类名的样式，并目检。
- **轮播**：`dashboard/components/carousel.vue` 改为从 antdv-next 显式导入 `Carousel`。
- **图片预览**：`SpAImagePreview` 作为应用本地组件保留。

### 2.6 必须保留的本仓特有配置

- `optimize.ts` 的构建选项：terser 去掉 console、`optimizeDeps.include`、CSS modules、关闭 HMR。
- `WRAPPED_SP_COMPONENTS` 的三个名字（不要换成 spark-user-web 的五个）。
- 开发服务器的代理地址（`127.0.0.1:8090`）与自动打开浏览器。
- link 模式用到的插件与别名。

不要移植 spark-user-web 的 `manualChunks`、`onwarn`、环境变量驱动的端口与代理。

### 2.7 运行时单例别名

本仓现在只给 `vue` 配了一个相对路径别名，`dayjs`、`antdv-next` 等没有。照 spark-user-web 的 `appRuntimeAliases` 补齐（vue、dayjs、antdv-next、icons、vueuse、vue-echarts、ace、echarts），`ace-builds` 的别名也要补进 `optimize.ts`。涉及到的包都在依赖里。

### 2.8 门禁

- 接入组件库新增的组件名可解析检查（`sparkzxl-component-library/specs/tools/check-sp-resolvable.mjs`）。
- `Dockerfile` 的构建阶段加一行 `pnpm lint:check`，与本仓之外的阻断口径一致。

### 2.9 文档小修

`AGENTS.md` 里写的组件库版本是 2.0.1，实际安装的是 2.0.2，改正。

## 3. 验证

```bash
pnpm install
pnpm lint:check                 # 10 个检查脚本 + eslint
pnpm build                      # vue-tsc 类型检查 + vite 构建
pnpm build:normal
pnpm dev:restart                # --force 重启
```

- 第一次 `build` 里类型检查会读旧的类型声明文件，构建一次之后要再跑一次。
- **另外跑一次非 link 模式**：临时去掉 `VITE_LINK_COMPONENTS` 再起开发服务器。link 模式下解析器会去改组件库源码里的模板，不是生产路径。
- 在浏览器里检查：登录、用到 `SpList` 的两个页面、用到 `SpAlert` 的五个页面、工作台轮播、任意一个配置驱动的增删改查页、亮暗两态。
- 在控制台和构建产物里搜 `Failed to resolve component`，应当没有。

## 4. 风险与回滚

| 风险 | 对策 |
| --- | --- |
| 构建插件跨大版本升级后的行为差异 | spark-user-web 在相同版本上运行；配置逐项对照；构建报错就回退这两个版本单独排查 |
| 解析器接管的组件里有名字漏改 | 未改的名字在构建时会报「导出不存在」，是显式失败；可解析性检查兜底 |
| 两个改名后的渲染变化 | 逐处改写并目检 |
| 残留引用解析到过期的 `.js` 副本 | 同一次改动里删掉两个引用方；保留扩展名顺序 |
| 新插件的 Node 下限（20.19）高于 Docker 镜像（20.14） | 本次不动镜像；安装只是告警；Jenkins 实际构建列为门禁 |

单独开短分支 `chore/registry-alignment`，一个提交。出问题整体回退，没有数据影响。

## 5. 估算

1–1.5 人日，含非 link 模式冒烟与目检。
