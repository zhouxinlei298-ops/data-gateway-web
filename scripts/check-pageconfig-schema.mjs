#!/usr/bin/env node
/**
 * pageconfig 契约门禁（阶段 3）：调用 @sparkzxl/shared-types/validate 的共享校验器。
 *
 * 共享校验器负责 JSON Schema 结构、字段类型枚举、method 大小写警告与 x- 扩展；
 * 本脚本仅追加宿主扩展字段类型与宿主特有的旧按钮词汇提醒规则。
 */
import { readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { collectConfigFiles, validateConfig } from '@sparkzxl/shared-types/validate';

const EXTRA_FIELD_TYPES = [];
const EVENT_TYPES = new Set(['save', 'update', 'delete', 'query', 'reset', 'view', 'custom']);

const failures = [];
const warnings = [];

const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

/** 宿主特有规则：旧 Arco 专属 type 禁止新增；旧 type 与自定义 eventType 给出迁移提示。 */
function checkHostButton(button, where) {
  if (!isRecord(button)) return;
  const label = button.method ?? button.label;
  if (button.type === 'secondary' || button.type === 'outline') {
    failures.push(`${where} 按钮 ${label} 使用 Arco 专属 type="${button.type}"，请改写为 intent/variant`);
  }
  if (button.type !== undefined && button.intent === undefined) {
    warnings.push(`${where} 按钮 ${label} 仍在使用旧 type，建议迁移为 intent/variant`);
  }
  if (typeof button.eventType === 'string' && button.eventType && !EVENT_TYPES.has(button.eventType)) {
    warnings.push(`${where} 按钮 ${label} 使用了宿主自定义 eventType="${button.eventType}"（合法，建议补进契约常量）`);
  }
}

function visitButtonLists(value, where) {
  if (Array.isArray(value)) {
    value.forEach((item) => visitButtonLists(item, where));
    return;
  }
  if (!isRecord(value)) return;
  if (Array.isArray(value.buttonList)) {
    value.buttonList.forEach((button) => checkHostButton(button, where));
  }
  Object.entries(value).forEach(([key, child]) => {
    if (key !== 'buttonList') visitButtonLists(child, where);
  });
}

const srcDir = join(process.cwd(), 'src');
const files = collectConfigFiles(srcDir);

for (const file of files) {
  const where = relative(process.cwd(), file).split(sep).join('/');
  let config;
  try {
    config = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    failures.push(`${where} JSON 解析失败：${error.message}`);
    continue;
  }
  const result = validateConfig(config, { extraFieldTypes: EXTRA_FIELD_TYPES });
  result.violations.forEach((issue) => failures.push(`${where} ${issue.path}：${issue.message}`));
  result.warnings.forEach((issue) => warnings.push(`${where} ${issue.path}：${issue.message}`));
  visitButtonLists(config, where);
}

console.log('pageconfig 契约检查：');
console.log(`  - 扫描范围：T3-4 规则（${files.length} 份页面/表单配置；共享 JSON Schema + 宿主扩展类型）`);
if (failures.length) {
  failures.forEach((item) => console.error(`  ✗ ${item}`));
  console.error(`pageconfig 契约检查失败：${failures.length} 处`);
  process.exit(1);
}
warnings.slice(0, 20).forEach((item) => console.log(`  ⚠ ${item}`));
console.log(`pageconfig 契约检查通过（警告 ${warnings.length} 处）。`);
