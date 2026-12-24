#!/usr/bin/env node
/**
 * 主色硬编码门禁。
 *
 * 语义主色的唯一来源是框架无关契约的调色板层
 * （sparkzxl-component-library/packages/design-tokens/src/palette.less，应用侧见
 * `src/assets/style/sp-palette.less`）；生效链路是
 * 契约 →（AntDV 适配器 → ConfigProvider）+（SpThemeTokenBridge → --sp-*）。
 * 渐变、半透明叠加等派生值统一在契约里定义（`--sp-primary-gradient*`、`--sp-primary-alpha-*`）。
 *
 * 业务样式里再写死 `#165dff` / `#4080ff` / `rgba(22, 93, 255, …)` 会导致换品牌色时漏改，
 * 本脚本用于拦截回流。
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const root = process.cwd();
const srcRoot = join(root, 'src');
const sourceExtensions = new Set(['.vue', '.ts', '.tsx', '.js', '.less', '.css']);

/**
 * 允许声明主色色值的位置：调色板层 + 过渡期静态主题契约（派生 token）。
 *
 * 调色板层（`sp-palette.less`）是宿主色值字面量的唯一来源；`theme-contract.less` 只做引入与声明。
 */
const allowedFiles = new Set(['src/assets/style/theme-contract.less', 'src/assets/style/sp-palette.less']);

const forbidden = [
  { pattern: /#165dff/i, hint: '主色 6 号色' },
  { pattern: /#4080ff/i, hint: '主色 5 号色' },
  { pattern: /#40a9ff/i, hint: '主色浅色' },
  { pattern: /#69b8ff/i, hint: '主色浅色' },
  { pattern: /#1677ff/i, hint: 'AntDV 默认主色' },
  { pattern: /rgba?\(\s*22\s*[, ]\s*93\s*[, ]\s*255/, hint: '主色 6 号色' },
  { pattern: /rgba?\(\s*64\s*[, ]\s*128\s*[, ]\s*255/, hint: '主色 5 号色' },
  { pattern: /rgba?\(\s*64\s*[, ]\s*169\s*[, ]\s*255/, hint: '主色浅色' },
];

function walk(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) return walk(fullPath);
    return sourceExtensions.has(extname(fullPath)) ? [fullPath] : [];
  });
}

const failures = [];
for (const file of walk(srcRoot)) {
  const rel = relative(root, file).replaceAll('\\', '/');
  if (allowedFiles.has(rel)) continue;
  const text = readFileSync(file, 'utf8');
  for (const { pattern, hint } of forbidden) {
    const global = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`);
    for (const match of text.matchAll(global)) {
      const line = text.slice(0, match.index ?? 0).split('\n').length;
      failures.push(`${rel}:${line} 写死主色 ${match[0]}（${hint}）`);
    }
  }
}

console.log('主色硬编码检查：');
console.log(`  - 扫描范围：src/**（${[...sourceExtensions].join(' ')}）`);
console.log('  - 唯一来源：sp-palette.less（宿主调色板）→ 契约 → AntDV 适配器 + --sp-*');
if (failures.length) {
  console.error('\n发现写死的主色，请改用主色令牌：');
  failures.forEach((line) => console.error(`  - ${line}`));
  console.error(
    '  可用令牌：rgb(var(--sp-primary-rgb-5)) / rgb(var(--sp-primary-rgb-6))、--sp-primary-5/6、--sp-primary-gradient、--sp-primary-gradient-soft、--sp-primary-alpha-10/12/14/20/22/30',
  );
  process.exit(1);
}
console.log('主色硬编码检查通过。');
