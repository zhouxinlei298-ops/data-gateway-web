#!/usr/bin/env node
/**
 * SP token 编号变量门禁（已归零）。
 *
 * 契约（sparkzxl-component-library/specs/antdv-token-contract.md）规定：
 * - 中性色用语义名：--sp-color-text-primary / --sp-color-surface-container / --sp-color-border-default …
 * - 语义色阶用 Arco 编号：--sp-primary-1..7 / --sp-success-1..7 / --sp-warning-1..7 / --sp-danger-1..7 / --sp-link-1..7
 * - 通道式主色阶：--sp-primary-rgb-1..7（供 rgb() 使用）
 *
 * 因此 `--sp-color-text-1`、`--sp-color-bg-2`、`--sp-color-neutral-3` 这类「中性色编号」不再允许出现；
 * 存量已归零，本脚本用于拦截回流。
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const root = process.cwd();
const srcRoot = join(root, 'src');
const scanExtensions = new Set(['.vue', '.ts', '.tsx', '.less', '.css']);

/** 存量已归零（2026-09-28），基线保持 0。 */
const BASELINE_COUNT = 0;

/** 匹配 Arco 风格编号 CSS 变量 */
const BANNED_PATTERN = /var\(--sp-color-(?:text|bg|border|fill|neutral)-\d+\)/g;

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...walk(full));
    } else if (scanExtensions.has(extname(full))) {
      files.push(full);
    }
  }
  return files;
}

function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index; i++) {
    if (text[i] === '\n') line++;
  }
  return line;
}

const violations = [];

for (const file of walk(srcRoot)) {
  const rel = relative(root, file).replaceAll('\\', '/');
  const text = readFileSync(file, 'utf8');
  for (const match of text.matchAll(BANNED_PATTERN)) {
    violations.push({
      file: rel,
      line: lineOf(text, match.index),
      variable: match[0],
    });
  }
}

console.log('SP token 编号变量棘轮检查：');
console.log(`  - 基线：${BASELINE_COUNT}`);
console.log(`  - 当前：${violations.length}`);

if (violations.length > BASELINE_COUNT) {
  const newOnes = violations.slice(BASELINE_COUNT);
  console.error(`\n发现 ${violations.length - BASELINE_COUNT} 处新增 Arco 编号变量（超过基线 ${BASELINE_COUNT}）：`);
  newOnes.forEach((v) => console.error(`  - ${v.file}:${v.line} ${v.variable}`));
  console.error('\n请改用语义变量：');
  console.error('  --sp-color-text-1     → --sp-color-text-primary（text-2/3/4 → -secondary/-tertiary/-quaternary）');
  console.error('  --sp-color-bg-2       → --sp-color-surface-container（bg-1 → -surface-page）');
  console.error('  --sp-color-border-2   → --sp-color-border-default');
  console.error('  --sp-color-fill-1     → --sp-color-fill-subtle（fill-2/3 → -selected/-pressed）');
  console.error('  --sp-color-neutral-*  → --sp-color-fill-subtle / --sp-color-border-default / --sp-color-text-tertiary');
  console.error('  语义色阶用 Arco 编号：--sp-primary-6 / --sp-danger-6 / --sp-success-1 …');
  process.exit(1);
}

if (violations.length < BASELINE_COUNT) {
  console.log(`  ✓ 存量减少了 ${BASELINE_COUNT - violations.length} 处，建议将 BASELINE_COUNT 下调为 ${violations.length}`);
}

console.log('SP token 编号变量棘轮检查通过。');
