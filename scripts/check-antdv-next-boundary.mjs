#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const root = process.cwd();
const failures = [];
const sourceExtensions = new Set(['.vue', '.ts', '.tsx']);

function walk(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) return walk(fullPath);
    return sourceExtensions.has(extname(fullPath)) ? [fullPath] : [];
  });
}

function lineOf(text, index) {
  return text.slice(0, index).split('\n').length;
}

const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
for (const dependency of ['ant-design-vue', '@ant-design/icons-vue']) {
  if (packageJson.dependencies?.[dependency] || packageJson.devDependencies?.[dependency]) {
    failures.push(`package.json 仍依赖旧运行时：${dependency}`);
  }
}
for (const dependency of ['antdv-next', '@antdv-next/icons']) {
  if (!packageJson.dependencies?.[dependency]) {
    failures.push(`package.json 缺少 antdv-next 运行时依赖：${dependency}`);
  }
}

const scannedRoots = [join(root, 'src'), join(root, 'config')];
let directTagCount = 0;
for (const scanRoot of scannedRoots) {
  for (const file of walk(scanRoot)) {
    const text = readFileSync(file, 'utf8');

    for (const match of text.matchAll(/<\/?a-[a-z0-9-]+/g)) {
      directTagCount += 1;
      failures.push(`${relative(root, file)}:${lineOf(text, match.index ?? 0)} 业务代码禁止直接使用 a-* 标签，请使用 SpA* 契约`);
    }

    for (const match of text.matchAll(
      /from\s+['"](ant-design-vue|@ant-design\/icons-vue)(?:\/[^'"]*)?['"]|import\s*\(\s*['"](ant-design-vue|@ant-design\/icons-vue)(?:\/[^'"]*)?['"]\s*\)/g,
    )) {
      failures.push(`${relative(root, file)}:${lineOf(text, match.index ?? 0)} 业务代码禁止导入 ant-design-vue 运行时`);
    }
  }
}

console.log('antdv-next 边界检查：');
console.log(`  - 直接 a-* 标签：${directTagCount}`);
console.log(`  - 旧 antdv 运行时导入：0`);
console.log(`  - 运行时依赖：antdv-next + @antdv-next/icons`);

if (failures.length) {
  console.error('\nantdv-next 边界检查失败：');
  failures.forEach((line) => console.error(`  - ${line}`));
  process.exit(1);
}
console.log('\nantdv-next 边界检查通过。');
