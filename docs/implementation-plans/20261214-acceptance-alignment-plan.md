# DGW 验收改造实施计划（20261214）

> 类型：实施计划 · 来源：验收 16 条问题（裁决版清单见 [../acceptance-issues-20261214.md](../acceptance-issues-20261214.md)）· 状态：待执行
> 设计稿真相源：`sparkzxl-component-library/docs/design-system/index.html`
> 基线：上一批已提交 `6099040`（高度契约 + 顶栏 60px + 二级菜单竖条）；本计划改动自 `6099040` 起叠加。

## 一、裁决记录（2026-12-14 grill 已确认，不再重议）

| # | 决策 |
| --- | --- |
| R1 | 上一批 9 文件已 commit（6099040），本批 diff 独立 |
| R2 | 三段交付：批次 0+A → 验收 → 批次 B → 验收 → 批次 C |
| R3 | 粒度：结构 + 交互 + 令牌对齐；间距字号就近取 token 档位，不逐像素 |
| #14 | 修导航逻辑为主；若涉及 roles 权限语义，先报告再动 |
| #12 | 维持 Drawer 形态，760 → 900 |
| #5 | 查看对象 = 任务定义详情；只读弹窗；动工前先出视觉方案确认 |
| #8/#6 | 维持 Tabs；移除左侧摘要；顶部统计徽标；拥挤随本次重排 |
| #10 | EditModal 内左右双栏 |
| #11 | 抽共享 ImportWizard，本批只接 3 处样板（接口配置/任务/应用） |
| #16 | 信息结构重组（在现有 WorkflowInstanceDetailModal 上重设计） |
| #2 | 设计稿为准，AUW 仅参照；AUW 更优项单独列出交裁决 |

## 二、批次 0 + A（第一段交付）

### 步骤 0.1 · #14 修复顶栏「平台配置」点击
- [ ] 浏览器复现：登录后点击「平台配置」，观察 URL/侧栏/控制台（记录根因）
- [ ] 按根因修复（候选：`src/hooks/navigation.ts` 的 findFirstLeaf 跳过 redirect 路由；`src/router/modules/sms-management.ts` redirect 子路由收敛为单一 redirect）
- [ ] 若确认 roles 过滤所致 → 停，报告后再动
- DoD：三分组点击均切换侧栏并落到第一个可达叶子页；控制台无报错；截图三分组各一张

### 步骤 A1 · #15 任务实例日志
- [ ] 修「调用记录」侧信息被遮挡的布局 bug
- [ ] 调用记录精简为：请求时间 / 请求耗时 / 响应状态码
- [ ] 错误 tab：`var(--sp-error-6)` 系语义红 + 等宽字体
- [ ] 日志容器对齐日志查看器规格（L3967）：只读、工具栏固定（自动换行/复制/下载）、内滚 max 280px
- 文件：`src/views/task-management/task-instance-list/module/TaskInstanceLogModal.vue`

### 步骤 A2 · #7 ApiDetailModal 结构摘要
- [ ] 摘要区全部字段 ellipsis + Tooltip；评估列宽分配
- 文件：`ApiDetailModal.vue`

### 步骤 A3 · #12 值映射
- [ ] 源值→目标值合并列（箭头连接）；补「更新时间」列；Drawer 760→900
- 文件：`value-mapping-management/index.vue`、`ValueMappingRulePanel.vue`、`ValueMappingRuleDrawer.vue`

### 步骤 A4 · #3 task-list 表格对齐
- [ ] PTable 规格 DOM 取证（表头 50/行高 48/状态胶囊/操作列语义/分页），列差异清单
- [ ] 逐项对齐；文件：`task-list/`、`pageconfig/task.json`

### 步骤 A5 · #5 任务查看（先方案后实施）
- [ ] 出视觉方案：弹窗布局 + 字段清单 + 操作列示意 → 用户确认
- [ ] 实施：操作列「查看」（primary 文字、view 语义）+ 只读详情弹窗；同步 task.json

### 第一段通用 DoD
- [ ] lint:check 0 error / type-check:link / build 全绿（auto-components.d.ts 备份恢复）
- [ ] 三视口（1440/1280/375）DOM 几何 + 前后对比截图
- [ ] 停下交用户验收

## 三、批次 B（第二段交付）

### 步骤 B1 · #2 登录表单对齐
- [ ] 与 AUW 并排 DOM+截图比对 → 差异清单 → 按设计稿认证家族（L1111-1325）对齐；AUW 更优项单独列表
- 文件：`src/views/login/`

### 步骤 B2 · #4 TransformTaskForm 对齐多步骤向导（L2889）
- [ ] 步骤头（✓/当前态/描述）+「第 N 步共 M 步」+ 底部固定控制条 + Modal 外层提交
- 文件：`task-list/module/TransformTaskForm.vue`

### 步骤 B3 · #13 WorkflowConfigModal 对齐工作流配置（L3641）
- [ ] 四段步骤条 + 分区 header + 前置依赖约束 + 校验失败定位步骤
- 文件：`workflow-config/components/WorkflowConfigModal.vue`

### 步骤 B4 · #10 规则模板双栏编辑器（L3382）
- [ ] EditModal 左右双栏：左规则（类型+只读骨架+JSON+参数）/ 右实时预览表单；SCHEMA LOCKED 徽标
- 文件：`mapping-rule-template-management/`

### 步骤 B5 · #11 批量导入 ImportWizard（L3477）
- [ ] 抽共享组件（选择模式→上传→校验→确认→错误报告；部分失败可下载明细）
- [ ] 接入 3 处样板：接口配置 / 任务 / 应用；其余 3 处登记后续
- 第二段通用 DoD 同第一段

## 四、批次 C（第三段交付）

### 步骤 C1 · #8+#6 ApiDetailModal 重设计（L3291）
- [ ] 顶部摘要条（方法徽标+名称+路径+应用+状态+复制JSON/保存）+ 统计徽标（字段数/必填数）
- [ ] 四 Tab；移除左侧接口摘要；接口配置 tab 重排
### 步骤 C2 · #9 模型管理编辑弹框
- [ ] 与 C1 共用 Modal 结构组件；文件：`model-list/module/`
### 步骤 C3 · #16 工作流实例详情重组
- [ ] 摘要条 + 节点时间线 + 日志区（复用 A1 规格）+ 失败节点定位；在现有 DetailModal 上重设计
- 第三段通用 DoD 同前

## 五、风险与回滚

| 风险 | 缓解 |
| --- | --- |
| #14 若根因在权限过滤，改动影响权限语义 | 已裁决：先报告再动 |
| C1/C2 共用组件重构波及 ApiContractFieldWorkbench 等内嵌组件 | 重构前快照 DOM 基线；逐 Tab 迁移；每步截图 |
| EditModal 双栏改造影响 27 个使用方 | #10 只改 mapping-rule-template 自身弹窗实现，不动共享 EditModal |
| ImportWizard 各页导入字段/接口差异大 | 组件只定骨架（步骤/上传/校验/报告），字段映射由调用方注入 |
| HMR 状态残留导致误判 | 每步验证前硬刷新；关键页重启 dev 后复验 |

## 六、状态跟踪

| 条目 | 状态 | 段 | 验收 |
| --- | --- | --- | --- |
| #14 | 待执行 | 0+A | - |
| #15 / #7 / #12 / #3 / #5 | 待执行 | 0+A | - |
| #17 任务实例列表页对齐审计 Pattern（2026-12-14 补登记，与 #16 共享组件） | 待排期 | 建议 C | - |
| #2 / #4 / #13 / #10 / #11 | 待执行 | B | - |
| #8 / #9 / #16 | 待执行 | C | - |

## 七、执行约定

不擅自 commit/push；每段验收通过后由用户决定提交。禁改 Jenkinsfile / CI Dockerfile / menuWidth / welcome / dashboard。
不重开：圆角 4/6、无双层背景、无固定列、侧栏 236、顶栏 60px、高度契约。8090/5174 常驻环境不停。
