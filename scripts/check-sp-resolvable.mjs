#!/usr/bin/env node
/**
 * check-sp-resolvable.mjs — 组件名可解析性门禁
 *
 * 扫描一个应用的 src（.vue/.ts），收集所有 Sp 开头的组件标签（PascalCase 与
 * kebab-case）以及从 @sparkzxl/ui-components 导入的 Sp* 名字，逐个核对：
 *   1. 是组件库的导出（以该应用 node_modules 里实际安装的 @sparkzxl/ui-components
 *      为准，export * 链逐层解析，只看入口文件会漏 spa 等聚合导出）；
 *   2. 或是应用本地导入/注册（任意模块的 import 绑定、app.component 全局注册）；
 *   3. 或是应用本地组件文件（src 下 <Name>.vue）。
 * 三者都不满足即视为不可解析，退出码 1 并列出名字与所在文件。
 *
 * 用法：node check-sp-resolvable.mjs <应用根目录>
 * 库名单解析自 node_modules/@sparkzxl/ui-components/dist/index.d.ts（pnpm 符号链接
 * 会被 realpath 解开）；dist 缺失时报错退出 2。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.argv[2];
if (!ROOT) {
  console.error('用法：node check-sp-resolvable.mjs <应用根目录>');
  process.exit(2);
}
const appRoot = path.resolve(ROOT);
const srcDir = path.join(appRoot, 'src');
if (!fs.existsSync(srcDir)) {
  console.error(`应用 src 目录不存在：${srcDir}`);
  process.exit(2);
}

// ---------------------------------------------------------------------------
// 库导出名单：解析应用安装的 @sparkzxl/ui-components 的 dist/index.d.ts
// ---------------------------------------------------------------------------

const pkgDir = (() => {
  const p = path.join(appRoot, 'node_modules', '@sparkzxl', 'ui-components');
  if (!fs.existsSync(p)) return null;
  return fs.realpathSync(p);
})();
if (!pkgDir) {
  console.error('应用未安装 @sparkzxl/ui-components（node_modules 里找不到）');
  process.exit(2);
}
const distDir = path.join(pkgDir, 'dist');
const entry = path.join(distDir, 'index.d.ts');
if (!fs.existsSync(entry)) {
  console.error(`组件库 dist 类型入口缺失：${entry}（先构建组件库或重新 install）`);
  process.exit(2);
}

/** 把 .d.ts 里的相对说明符解析成实际文件；找不到返回 null */
function resolveDts(fromDir, spec) {
  const base = path.resolve(fromDir, spec);
  for (const candidate of [`${base}.d.ts`, path.join(base, 'index.d.ts'), `${base}.d.mts`]) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

/** 从一个 .d.ts 收集它直接声明的导出名，并返回它 star 再导出的文件 */
function collectFromFile(file, exported, visited, starDeps) {
  if (visited.has(file)) return;
  visited.add(file);
  const text = fs.readFileSync(file, 'utf8');
  const dir = path.dirname(file);

  // export { A, B as C } [from './x'] / export type { ... }
  const namedRe = /export\s+(?:type\s+)?\{([^}]*)\}(?:\s*from\s*['"]([^'"]+)['"])?/g;
  for (const m of text.matchAll(namedRe)) {
    const fromSpec = m[2];
    const fromFile = fromSpec ? resolveDts(dir, fromSpec) : null;
    for (const spec of m[1].split(',')) {
      const parts = spec.split(/\s+as\s+/).map((s) => s.trim().replace(/^['"]|['"]$/g, ''));
      if (!parts[0]) continue;
      const exportedName = parts[1] || parts[0];
      // 带 from 的是纯再导出，只有 as 后面的名字对外可见；不带 from 的导出 as 后面的名字
      exported.add(exportedName);
      if (parts[1] && !fromSpec) exported.add(parts[0]);
    }
    if (fromSpec && fromFile) starDeps.push(fromFile);
  }

  // export * [as NS] from './x'
  const starRe = /export\s+\*(?:\s+as\s+(\w+))?\s*from\s*['"]([^'"]+)['"]/g;
  for (const m of text.matchAll(starRe)) {
    if (m[1]) exported.add(m[1]); // 命名空间导出只贡献 NS 本身
    const target = resolveDts(dir, m[2]);
    if (target) collectFromFile(target, exported, visited, starDeps);
    else console.warn(`[warn] 无法解析 star 导出目标：${m[2]}（于 ${file}）`);
  }

  // export declare const/class/function/enum/let/var X、export abstract class X
  const declRe = /export\s+(?:declare\s+)?(?:default\s+)?(?:abstract\s+)?(?:const|class|function\*?|enum|let|var)\s+(\w+)/g;
  for (const m of text.matchAll(declRe)) exported.add(m[1]);

  // export type X = / export interface X
  const typeRe = /export\s+(?:type\s+(\w+)\s*=|interface\s+(\w+))/g;
  for (const m of text.matchAll(typeRe)) exported.add(m[1] || m[2]);
}

const libraryExports = new Set();
collectFromFile(entry, libraryExports, new Set(), []);

// ---------------------------------------------------------------------------
// 应用扫描：收集 Sp* 标签与导入，同时构建本地可解析名单
// ---------------------------------------------------------------------------

function listSourceFiles(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const stat = fs.lstatSync(full);
    if (stat.isSymbolicLink() || name === 'node_modules') continue;
    if (stat.isDirectory()) listSourceFiles(full, out);
    else if (/\.(vue|ts|tsx)$/.test(name) && !name.endsWith('.d.ts')) out.push(full);
  }
  return out;
}

function kebabToPascal(tag) {
  return tag
    .split('-')
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join('');
}

const files = listSourceFiles(srcDir);
const tagUsages = []; // { name, file }
const localNames = new Set(); // 本地导入绑定 / 全局注册 / 本地组件文件名

for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  const rel = path.relative(appRoot, file);

  // Sp* 标签（PascalCase 与 kebab-case）
  for (const m of text.matchAll(/<(Sp[A-Z]\w*)(?=[\s/>])/g)) tagUsages.push({ name: m[1], file: rel });
  for (const m of text.matchAll(/<(sp-[a-z][\w-]*)(?=[\s/>])/g)) tagUsages.push({ name: kebabToPascal(m[1]), file: rel });

  // 本地导入绑定（任意来源）：import { X as Y }, import X, import * as X
  const importRe = /import\s+(?:type\s+)?(?:(\w+)\s*,\s*)?(?:\*\s+as\s+(\w+)|\{([^}]*)\})?\s*from\s*['"][^'"]+['"]/g;
  for (const m of text.matchAll(importRe)) {
    for (const binding of [m[1], m[2], ...(m[3] ? m[3].split(',') : [])]) {
      if (!binding) continue;
      const name = binding.split(/\s+as\s+/).pop().trim();
      if (/^Sp[A-Z]/.test(name)) localNames.add(name);
    }
  }
  // 全局注册：app.component('SpFoo', ...)
  for (const m of text.matchAll(/component\(\s*['"](Sp[A-Z]\w*)['"]/g)) localNames.add(m[1]);
}

// 本地组件文件：src 下 <Name>.vue（含 index.vue 所在目录名）
for (const file of files) {
  if (!file.endsWith('.vue')) continue;
  const base = path.basename(file);
  if (/^Sp[A-Z]\w*\.vue$/.test(base)) localNames.add(base.slice(0, -4));
  if (base === 'index.vue') {
    const dirName = path.basename(path.dirname(file));
    if (/^Sp[A-Z]/.test(dirName)) localNames.add(dirName);
  }
}

// ---------------------------------------------------------------------------
// 判定与输出
// ---------------------------------------------------------------------------

const unresolved = [];
for (const { name, file } of tagUsages) {
  if (!/^(Sp[A-Z]|Sp$)/.test(name)) continue;
  if (libraryExports.has(name) || localNames.has(name)) continue;
  unresolved.push({ name, file });
}
for (const { name, file } of tagUsages) void file;

const importedSp = new Set();
for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  const libRe = /import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*['"]@sparkzxl\/ui-components['"]/g;
  for (const m of text.matchAll(libRe)) {
    for (const spec of m[1].split(',')) {
      const name = spec.split(/\s+as\s+/).pop().trim();
      if (/^Sp[A-Z]/.test(name) && !libraryExports.has(name) && !localNames.has(name)) {
        unresolved.push({ name, file: path.relative(appRoot, file) });
      }
      void importedSp;
    }
  }
}

const seen = new Set();
const report = unresolved.filter((u) => {
  const key = `${u.name}@${u.file}`;
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});

if (report.length > 0) {
  console.error(`发现 ${report.length} 个不可解析的 Sp* 组件名：`);
  for (const u of report) console.error(`  - ${u.name}  @ ${u.file}`);
  console.error(`（名单来源：${path.relative(appRoot, entry)}，共 ${libraryExports.size} 个导出）`);
  process.exit(1);
}
console.log(
  `check-sp-resolvable：通过。Sp* 标签 ${tagUsages.length} 处，库导出 ${libraryExports.size} 个，本地可解析 ${localNames.size} 个。`,
);
