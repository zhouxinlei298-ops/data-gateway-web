# DGW 验收改造问题清单（2026-12-14 · 裁决版）

> 来源：用户视觉验收 16 条意见。设计稿真相源：`sparkzxl-component-library/docs/design-system/index.html`。
> 仓 / 分支：data-gateway-web @ feature-2.1。
> **裁决记录（2026-12-14 grill 第 1 轮，用户确认「按照建议来」）**：
> R1 先 commit 上一批 9 文件（高度契约+60px+竖条），两批 diff 独立；R2 三段验收（批次0+A / B / C 各停一次）；
> R3 落地粒度 = 结构+交互+令牌对齐，间距字号就近取 token 档位，不逐像素；
> #14 修导航逻辑为主，若涉及 roles 权限语义先报告再动；#12 维持 Drawer 加宽 900；
> #5 查看对象=任务定义详情，只读弹窗；#8+#6 维持 Tabs+移除左侧摘要+顶部统计徽标；
> #10 EditModal 内左右双栏；#11 ImportWizard 本批只接 3 处样板；#16 信息结构重组；#2 设计稿为准。

## 批次 0 · 功能 Bug（优先修）

### #14 顶栏「平台配置」点击不了【已裁决】
- 现状：点击顶栏一级菜单「平台配置」无响应。
- 线索：分组定义在 `src/hooks/navigation.ts` NAVIGATION_GROUPS（平台配置 = SmsManagement/System/user）；
  点击走 navigateToTopRoute → findFirstLeaf(children) → router.push。
- 嫌疑：① findFirstLeaf 命中 sms-management 的 redirect 子路由；② SmsManagement roles=['admin'] 过滤；③ user 路由名小写。
- 修法授权：**修导航逻辑（含 sms-management 路由 redirect 收敛）为主**；若实测确认是 roles 权限过滤导致，停下单独报告，不擅自改权限语义。
- 验收：三个顶栏分组点击均能切换侧栏并落到第一个可达叶子页，控制台无报错。

## 批次 A · 小而明确

### #7 结构摘要超宽【已裁决：Tooltip 为主 + 宽度评估】
- 全部摘要字段统一 ellipsis + Tooltip；同时评估摘要区列宽分配（宽度调整为辅）。
- 文件：ApiDetailModal.vue。

### #12 值映射【已裁决：维持 Drawer 加宽 900】
- 源值/目标值合并一列成组（PAID → 2 已支付，箭头连接）；补「更新时间」列；右栏 Drawer 760 → 900。
- 文件：value-mapping-management/index.vue、ValueMappingRulePanel.vue、ValueMappingRuleDrawer.vue。

### #15 任务实例日志【已裁决】
- **先修 bug**：「调用记录」侧信息被元素遮挡的布局问题（遮挡与精简是两件事，都要做）；
- 精简：调用记录只留请求时间/请求耗时/响应状态码；
- 错误 tab：语义红（--sp-error-6 系）+ 等宽字体；
- 容器对齐设计稿日志查看器（L3967）：只读、工具栏固定（自动换行/复制/下载）、内滚 max 280px 左右。
- 文件：TaskInstanceLogModal.vue。

### #3 task-list 分页表格
- 先按 PTable 规格（表头 50px/行高 48px/状态胶囊/操作列语义色/底部分页）DOM 取证差异，输出差异点后逐项对齐。
- 文件：task-list/、pageconfig/task.json。

### #5 任务查看按钮【已裁决：任务定义详情只读弹窗】
- 查看对象 = **转换任务定义**详情（非任务实例）；操作列加「查看」（primary 文字、view 语义）；
- **动工前先出视觉方案**（弹窗布局 + 字段清单 + 操作列改动示意），确认后实施；
- 同步 task.json 操作列与事件映射。

## 批次 B · 设计稿 Pattern 对齐

### #2 登录表单对齐【已裁决：设计稿为准】
- 与 AUW 登录页并排 DOM+截图比对，列差异清单；**设计稿认证页家族 Pattern（L1111-1325）为准**，
  AUW 仅参照；若 AUW 某项更优，单独列出交裁决，不擅自偏离设计稿。文件：src/views/login/。

### #4 TransformTaskForm 对齐【多步骤向导 L2889】
- 步骤头（✓完成态/当前态/步骤描述）、「第 N 步共 M 步」、底部固定上一步/下一步、Modal 外层提交、
  允许回看不隐藏失败字段。文件：task-list/module/TransformTaskForm.vue。

### #13 WorkflowConfigModal 对齐【工作流配置 L3641】
- 四段步骤条（✓START/节点定义/节点连线/配置完成校验提交）+ 分区 header + 前置依赖约束 + 校验失败定位步骤。
- 文件：workflow-config/components/WorkflowConfigModal.vue。

### #10 规则模板落地【规则模板与参数编辑 L3382】【已裁决：EditModal 内左右双栏】
- 左：规则类型 + 只读骨架 + JSON 配置 + 模板参数；右：参数生成的业务表单实时预览；
  SCHEMA LOCKED 徽标；参数名/类型随骨架，标签/必填/提示/选项可调。
- 文件：mapping-rule-template-management/。

### #11 批量导入落地【批量导入生命周期 L3477】【已裁决：本批 3 处样板】
- 事实：导入实现现状分散在 6 个页面（接口配置/模型/任务/任务实例/IP 白名单/应用），无共享组件。
- 本批：抽共享 ImportWizard（选择模式→上传→服务端校验→确认导入→结果与错误报告；
  校验通过前不得覆盖；部分失败可下载错误明细），只接接口配置/任务/应用 3 处样板；
  其余 3 处登记后续迁移，不在本批扩散。

### #17 任务实例列表页对齐【审计与任务记录 Pattern L5419】【2026-12-14 补充登记，建议归入批次 C】
- 设计稿「审计与任务记录 Pattern」与任务实例列表页强相关：顶部统计条（今日运行/成功/运行中/失败）、
  实例编号+任务名 subline、触发来源/耗时列、状态胶囊、操作列语义色（日志=view/取消=warning/重跑）；
  右侧执行日志面板为列表页滑出形态（与 #15 日志弹窗为两个载体，本批不改载体）。
- 与 #16 共享统计徽标/时间线/日志区组件，改造成本最低；三段计划原未登记此项，现补登记。

## 批次 C · 弹框重设计

### #8+#6 ApiDetailModal【已裁决：维持 Tabs + 移除左侧摘要 + 顶部统计】
- 顶部摘要条：方法徽标 + 接口名 + 路径 + 应用名 + 启用状态 + 复制 JSON/保存；
- Tabs：请求字段/请求 Header/响应字段/模型字段；左侧「接口摘要」移除，改顶部统计徽标（字段数/必填数）；
- **不改分步表单**（设计稿 Steps 边界：无顺序的内容分组 → Tabs）；接口配置 tab 拥挤随本次重排。

### #9 模型管理编辑弹框
- 与 #8 共用同一套 Modal 结构（顶部摘要条 + 模型字段 Tab）。
- 文件：model-list/module/（ModelConfig/ModelDataConfig/ModelDetailModal）。

### #16 工作流实例详情【已裁决：信息结构重组】
- 顶部摘要条（实例编号+工作流名+状态胶囊+触发时间+总耗时）+ 节点执行时间线（状态/耗时/入出参摘要）
  + 日志区复用 #15 规格 + 失败节点自动定位高亮。现状已有 WorkflowInstanceDetailModal（内嵌实例日志弹窗），重设计而非新建。

## 执行约定

1. 先 commit 上一批 9 文件，再开本批；本批按批次 0+A → B → C 三段交付，每段停下等用户验收。
2. 每段跑 lint:check（error=0）/ type-check:link / build；auto-components.d.ts 备份→恢复。
3. 视觉验证：8090/5174 常驻环境，HMR 生效；三视口 1440/1280/375，DOM 几何 + 截图取证，前后对比。
4. 禁止：擅自 commit/push（上批 commit 需用户确认后执行）、改 Jenkinsfile/Dockerfile、改 menuWidth、动 welcome/dashboard。
5. 不重开：圆角 4/6、无双层背景、无固定列、侧栏 236、顶栏 60px、高度契约。
