# 映射规则模板服务端实现约定

> **📌 文档定位**　类型：接口契约 · 受众：前后端联调 · 状态：活文档 · 真相源：代码（冲突时以代码为准）

> 本文档用于服务端实现“按规则类型维护映射规则模板 JSON”。前端只按本文定义的接口读取模板，不再长期维护模板 JSON 常量。

## 1. 目标

服务端提供一套“映射规则模板”能力，用于管理不同 `ruleType` 下可选的规则模板。

前端新增映射规则时流程为：

1. 用户选择 `ruleType`
2. 前端请求该类型下启用的模板列表
3. 用户选择模板
4. 前端回填 `ruleName`、`ruleConfig`、`templateParams`
5. 前端可在实际规则编码为空时，以 `templateCode` 作为默认建议值填充 `ruleCode`
6. 前端将模板 `id` 作为 `sourceTemplateId` 写入实际规则，用于追踪来源模板
7. 前端保存到现有 `sys_mapping_rule`

## 2. 规则类型枚举

服务端必须支持以下 `ruleType`：

```text
DEFAULT
CONDITION
COMPOSE
TYPE_CONVERSION
```

含义：

| ruleType | 含义 |
| --- | --- |
| DEFAULT | 默认值规则 |
| CONDITION | 条件规则 |
| COMPOSE | 字段合成规则 |
| TYPE_CONVERSION | 类型转换规则 |

## 3. 数据库表

建议新增表：`sys_mapping_rule_template`

```sql
CREATE TABLE sys_mapping_rule_template (
  id BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键',
  template_code VARCHAR(100) NOT NULL COMMENT '模板编码',
  template_name VARCHAR(100) NOT NULL COMMENT '模板名称',
  rule_type VARCHAR(50) NOT NULL COMMENT '规则类型：DEFAULT/CONDITION/COMPOSE/TYPE_CONVERSION',
  rule_config TEXT NOT NULL COMMENT '规则配置 JSON，支持 ${参数名} 占位符',
  template_params TEXT NULL COMMENT '模板参数 JSON 数组',
  sort INT NOT NULL DEFAULT 0 COMMENT '排序',
  status TINYINT(1) NOT NULL DEFAULT 1 COMMENT '状态：1启用，0禁用',
  remark VARCHAR(500) NULL COMMENT '备注',
  created_by VARCHAR(64) NULL COMMENT '创建人',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_by VARCHAR(64) NULL COMMENT '更新人',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_mapping_rule_template_code (template_code),
  KEY idx_mapping_rule_template_type_status_sort (rule_type, status, sort)
) COMMENT='映射规则模板表';
```

## 4. 初始化数据

服务端初始化以下模板。

### 4.1 DEFAULT

```sql
INSERT INTO sys_mapping_rule_template
(template_code, template_name, rule_type, rule_config, template_params, sort, status, remark)
VALUES
(
  'DEFAULT_STATIC_VALUE',
  '静态默认值',
  'DEFAULT',
  '{"type":"STATIC","value":"${value}"}',
  '[{"name":"value","label":"默认值","type":"TEXT","required":true,"placeholder":"请输入默认值"}]',
  10,
  1,
  '默认值规则：固定值'
);
```

### 4.2 CONDITION

```sql
INSERT INTO sys_mapping_rule_template
(template_code, template_name, rule_type, rule_config, template_params, sort, status, remark)
VALUES
(
  'CONDITION_SOURCE_EQ_VALUE',
  '源字段等于固定值',
  'CONDITION',
  '{"leftPath":"${sourceFieldPath}","operator":"EQ","rightValue":"${rightValue}"}',
  '[{"name":"sourceFieldPath","label":"条件源字段","type":"SOURCE_FIELD_PATH","required":true,"defaultStrategy":"CURRENT_SOURCE_FIELD","placeholder":"请选择条件源字段"},{"name":"rightValue","label":"比较值","type":"TEXT","required":true,"placeholder":"请输入比较值"}]',
  10,
  1,
  '条件规则：源字段等于固定值'
);
```

### 4.3 COMPOSE

```sql
INSERT INTO sys_mapping_rule_template
(template_code, template_name, rule_type, rule_config, template_params, sort, status, remark)
VALUES
(
  'COMPOSE_SEPARATOR_VALUE',
  '按分隔符合成字段',
  'COMPOSE',
  '{"type":"TEMPLATE","sourceFieldPaths":["${sourceFieldPaths}"],"separator":"${separator}"}',
  '[{"name":"sourceFieldPaths","label":"合成源字段","type":"SOURCE_FIELD_PATHS","required":true,"placeholder":"请选择合成源字段"},{"name":"separator","label":"分隔符","type":"TEXT","required":true,"placeholder":"例如 .、-、/、空格"}]',
  10,
  1,
  '字段合成规则：多个源字段按分隔符拼接'
);
```

### 4.4 TYPE_CONVERSION

```sql
INSERT INTO sys_mapping_rule_template
(template_code, template_name, rule_type, rule_config, template_params, sort, status, remark)
VALUES
(
  'TYPE_DATE_FORMAT_VALUE',
  '日期格式转换',
  'TYPE_CONVERSION',
  '{"type":"DATE_FORMAT","sourcePattern":"${sourcePattern}","targetPattern":"${targetPattern}"}',
  '[{"name":"sourcePattern","label":"源日期格式","type":"TEXT","required":true,"placeholder":"例如 yyyyMMdd"},{"name":"targetPattern","label":"目标日期格式","type":"TEXT","required":true,"placeholder":"例如 yyyy-MM-dd"}]',
  10,
  1,
  '类型转换规则：日期格式转换'
),
(
  'TYPE_DECIMAL_SCALE_VALUE',
  '小数精度转换',
  'TYPE_CONVERSION',
  '{"type":"DECIMAL_SCALE","scale":"${scale}","roundingMode":"${roundingMode}"}',
  '[{"name":"scale","label":"小数位数","type":"NUMBER","required":true,"placeholder":"请输入小数位数"},{"name":"roundingMode","label":"舍入模式","type":"SELECT","required":true,"options":[{"label":"四舍五入","value":"HALF_UP"},{"label":"直接截断","value":"DOWN"},{"label":"向上进位","value":"UP"}]}]',
  20,
  1,
  '类型转换规则：小数位数和舍入模式'
),
(
  'TYPE_BOOLEAN_NORMALIZE_VALUE',
  '布尔值标准化',
  'TYPE_CONVERSION',
  '{"type":"BOOLEAN_NORMALIZE","trueValues":"${trueValues}","falseValues":"${falseValues}"}',
  '[{"name":"trueValues","label":"真值集合","type":"TEXT_ARRAY","required":true,"placeholder":"输入后回车添加，例如 true、Y、1"},{"name":"falseValues","label":"假值集合","type":"TEXT_ARRAY","required":true,"placeholder":"输入后回车添加，例如 false、N、0"}]',
  30,
  1,
  '类型转换规则：布尔值标准化'
),
(
  'TYPE_NUMBER_NORMALIZE_VALUE',
  '数字类型转换',
  'TYPE_CONVERSION',
  '{"type":"NUMBER_NORMALIZE","numberType":"${numberType}"}',
  '[{"name":"numberType","label":"数字类型","type":"SELECT","required":true,"options":[{"label":"整数","value":"INTEGER"},{"label":"长整数","value":"LONG"},{"label":"小数","value":"DECIMAL"}]}]',
  40,
  1,
  '类型转换规则：数字类型转换'
);
```

## 5. 接口定义

> **范围说明**：§5.1 / §5.2 详述前端集成所需的**读取契约**（`list` / `getByTemplateCode`）。管理端后续扩展了完整 CRUD，当前 `/admin/mapping-rule-template` 共暴露 **8 个端点**，完整清单见下表；前端 `src/api/mapping-rule-template.ts` 已全部对接。

| 方法 | 路径 | 入参 | 返回 | 用途 |
|------|------|------|------|------|
| POST | `/page` | `current`、`size`（query）+ `MappingRuleTemplateQuery`（body） | `Page<MappingRuleTemplateVO>` | 管理端分页查询 |
| POST | `/list` | `MappingRuleTemplateQuery`（body） | `List<MappingRuleTemplateVO>` | 按类型/状态查启用模板（字段映射页接入用） |
| GET | `/getById` | `id`（query） | `MappingRuleTemplateVO` | 管理端按主键查 |
| GET | `/getByTemplateCode` | `templateCode`（query） | `MappingRuleTemplateVO` | 按模板编码查（字段映射页接入用） |
| GET | `/skeleton/list` | — | `List<MappingRuleSkeletonVO>` | 查询各 `ruleType` 的表单骨架（字段/组件/选项） |
| POST | `/save` | `MappingRuleTemplateSaveDTO`（body） | `boolean` | 新增模板 |
| POST | `/update` | `MappingRuleTemplateUpdateDTO`（body） | `boolean` | 修改模板 |
| POST | `/updateStatus` | `id`、`status`（query） | `boolean` | 启用/禁用模板 |

### 5.1 查询模板列表

```text
POST /admin/mapping-rule-template/list
```

请求体：

```json
{
  "ruleType": "TYPE_CONVERSION",
  "status": true
}
```

响应体：

```json
[
  {
    "id": 40001,
    "templateCode": "TYPE_DATE_FORMAT_VALUE",
    "templateName": "日期格式转换",
    "ruleType": "TYPE_CONVERSION",
    "ruleConfig": "{\"type\":\"DATE_FORMAT\",\"sourcePattern\":\"${sourcePattern}\",\"targetPattern\":\"${targetPattern}\"}",
    "templateParams": "[{\"name\":\"sourcePattern\",\"label\":\"源日期格式\",\"type\":\"TEXT\",\"required\":true,\"placeholder\":\"例如 yyyyMMdd\"},{\"name\":\"targetPattern\",\"label\":\"目标日期格式\",\"type\":\"TEXT\",\"required\":true,\"placeholder\":\"例如 yyyy-MM-dd\"}]",
    "sort": 10,
    "status": true,
    "remark": "类型转换规则：日期格式转换"
  }
]
```

排序规则：

```text
ORDER BY sort ASC, id ASC
```

### 5.2 根据模板编码查询模板

```text
GET /admin/mapping-rule-template/getByTemplateCode?templateCode=TYPE_DATE_FORMAT_VALUE
```

响应体：

```json
{
  "id": 40001,
  "templateCode": "TYPE_DATE_FORMAT_VALUE",
  "templateName": "日期格式转换",
  "ruleType": "TYPE_CONVERSION",
  "ruleConfig": "{\"type\":\"DATE_FORMAT\",\"sourcePattern\":\"${sourcePattern}\",\"targetPattern\":\"${targetPattern}\"}",
  "templateParams": "[{\"name\":\"sourcePattern\",\"label\":\"源日期格式\",\"type\":\"TEXT\",\"required\":true}]",
  "sort": 10,
  "status": true,
  "remark": "类型转换规则：日期格式转换"
}
```

## 6. DTO 约定

### 6.1 Query

```java
public class MappingRuleTemplateQuery {
    private String ruleType;
    private Boolean status;
}
```

### 6.2 VO

```java
public class MappingRuleTemplateVO {
    private Long id;
    private String templateCode;
    private String templateName;
    private String ruleType;
    private String ruleConfig;
    private String templateParams;
    private Integer sort;
    private Boolean status;
    private String remark;
    // 审计字段（服务端返回，前端当前未消费）
    private String createdBy;
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss") private LocalDateTime createdAt;
    private String updatedBy;
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss") private LocalDateTime updatedAt;
}
```

## 7. Controller 约定

> 实际 `MappingRuleTemplateController` 共 8 个方法（见 §5 表）。下例仅展示**前端读取契约**的两个核心方法；管理端 CRUD（`page` / `getById` / `skeleton/list` / `save` / `update` / `updateStatus`）签名见 §5 表与源码 `interfaces/controller/mapping/MappingRuleTemplateController.java`。

```java
@RestController
@RequestMapping("/admin/mapping-rule-template")
public class MappingRuleTemplateController {

    private final MappingRuleTemplateService mappingRuleTemplateService;

    public MappingRuleTemplateController(MappingRuleTemplateService mappingRuleTemplateService) {
        this.mappingRuleTemplateService = mappingRuleTemplateService;
    }

    @PostMapping("/list")
    public List<MappingRuleTemplateVO> list(@RequestBody MappingRuleTemplateQuery query) {
        return mappingRuleTemplateService.list(query);
    }

    @GetMapping("/getByTemplateCode")
    public MappingRuleTemplateVO getByTemplateCode(@RequestParam String templateCode) {
        return mappingRuleTemplateService.getByTemplateCode(templateCode);
    }
}
```

## 8. Service 约定

服务端必须做以下校验：

1. `ruleType` 只能是 `DEFAULT`、`CONDITION`、`COMPOSE`、`TYPE_CONVERSION`
2. `ruleConfig` 必须是合法 JSON
3. `templateParams` 如果不为空，必须是 JSON 数组
4. `templateParams[].name` 必须能在 `ruleConfig` 中找到对应 `${name}` 占位符
5. `SELECT` 类型参数必须配置非空 `options`

校验伪代码：

```java
public void validateTemplate(MappingRuleTemplate template) {
    assertRuleType(template.getRuleType());
    assertJsonObject(template.getRuleConfig(), "规则配置");

    List<TemplateParam> params = parseTemplateParams(template.getTemplateParams());
    Set<String> placeholders = extractPlaceholders(template.getRuleConfig());

    for (TemplateParam param : params) {
        if (!placeholders.contains(param.getName())) {
            throw new BizException("模板参数 " + param.getName() + " 未在规则配置中声明");
        }
        if ("SELECT".equals(param.getType()) && CollectionUtils.isEmpty(param.getOptions())) {
            throw new BizException("下拉参数 " + param.getName() + " 必须配置选项");
        }
    }
}
```

## 9. 前端接入约定

前端**已实现** `src/api/mapping-rule-template.ts`，覆盖 §5 全部 8 个端点（`page` / `list` / `getById` / `getByTemplateCode` / `listSkeletons` / `save` / `update` / `updateStatus`）。

字段映射页接入读取调用：

```ts
list({ ruleType, status: true })
```

前端期望字段名和本文响应保持一致：

```ts
interface MappingRuleTemplateVO {
  id: number | string;
  templateCode: string;
  templateName: string;
  ruleType: 'DEFAULT' | 'CONDITION' | 'COMPOSE' | 'TYPE_CONVERSION';
  ruleConfig: string;
  templateParams?: string;
  sort?: number;
  status: boolean;
  remark?: string;
}
```

## 10. 验收标准

服务端完成后，以下请求必须成功。

### 10.1 查询类型转换模板

请求：

```bash
curl -X POST http://localhost:8080/admin/mapping-rule-template/list \
  -H 'Content-Type: application/json' \
  -d '{"ruleType":"TYPE_CONVERSION","status":true}'
```

期望：

```text
返回数组非空，包含 TYPE_DATE_FORMAT_VALUE、TYPE_DECIMAL_SCALE_VALUE、TYPE_BOOLEAN_NORMALIZE_VALUE、TYPE_NUMBER_NORMALIZE_VALUE。
```

### 10.2 根据模板编码查询模板

请求：

```bash
curl 'http://localhost:8080/admin/mapping-rule-template/getByTemplateCode?templateCode=COMPOSE_SEPARATOR_VALUE'
```

期望：

```text
返回 ruleType = COMPOSE，ruleConfig 包含 ${sourceFieldPaths} 和 ${separator}。
```

## 11. 与现有 sys_mapping_rule 的关系

`sys_mapping_rule_template` 是“模板库”，用于新增规则时回填默认配置。

`sys_mapping_rule` 是“实际规则”，字段映射页面只加载启用的实际规则。

`sys_mapping_rule_template.template_code` 是模板编码，只用于定位模板。

`sys_mapping_rule.rule_code` 是实际规则编码，由用户输入或由前端基于模板编码给出默认建议；二者不应视为同一个领域字段。

`sys_mapping_rule.source_template_id` 是实际规则的来源模板 ID，用于管理端回显和追踪，不参与字段映射执行。

关系：

```text
sys_mapping_rule_template.id -> sys_mapping_rule.source_template_id
sys_mapping_rule_template -> 新增时复制配置 -> sys_mapping_rule -> 字段映射页面使用
```

服务端不应在字段映射执行时依赖模板表；执行时仍以 `sys_mapping_rule.ruleConfig` 和映射记录 `transformExpr` 为准。
