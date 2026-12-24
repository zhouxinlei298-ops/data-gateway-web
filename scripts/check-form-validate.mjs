/**
 * 门禁：禁止用 AntDV `form.validate()` 的返回值做条件判断。
 *
 * Ant Design Vue 的 `form.validate()` 在校验通过时 **resolve 表单值对象**（见
 * `node_modules/ant-design-vue/es/form/Form.js`：`Promise.resolve(getFieldsValue(namePathList))`），
 * 只有校验失败时才 reject。而 Arco Design 时代通过时 resolve 的是 undefined，
 * 于是迁移期沿用下来的这些写法会整体反转语义、静默吞掉提交：
 *
 *   const res = await formRef.value?.validate();
 *   if (res) return;              // 永远命中：提交后再也不会执行
 *   if (res === undefined) { … }  // 永远进不去：提交代码块成了死代码
 *
 * 正确写法（与组件库 EditForm 一致）：
 *
 *   try {
 *     await formRef.value?.validate();
 *   } catch {
 *     return;                     // 校验失败：由 Antd Form 展示字段错误
 *   }
 */
import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, extname, join, relative, resolve } from 'node:path';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(scriptDir, '..');
const componentLibraryRoot =
  process.env.SPARKZXL_COMPONENT_LIBRARY_ROOT || resolve(appRoot, '../../apollo-user-project/spark/sparkzxl-component-library');

// CI/Docker 构建上下文里没有相邻的组件库仓库：库源码不可用时降级为只扫应用侧，
// 库内部的 validate 用法约束由组件库自己的门禁负责。
const libraryUiSrc = join(componentLibraryRoot, 'packages/ui-components/src');
const hasLibrarySrc = existsSync(libraryUiSrc);
if (!hasLibrarySrc) {
  console.warn(`[check-form-validate] 组件库源码不可用（${libraryUiSrc}），本次仅扫描应用侧 src。`);
}
const scanRoots = [join(appRoot, 'src'), ...(hasLibrarySrc ? [libraryUiSrc] : [])];
const extensions = ['.vue', '.ts', '.tsx'];

async function collectFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;
      files.push(...(await collectFiles(fullPath)));
      continue;
    }
    if (extensions.includes(extname(entry.name))) files.push(fullPath);
  }
  return files;
}

/** 匹配 AntDV 表单校验：`form.validate(...)` 或显式导入的 `validate(...)`。 */
const VALIDATE_ASSIGN = /\bconst\s+([A-Za-z_$][\w$]*)\s*=\s*await\s+((?:[\w$.?]+\.)?validate\s*\([^)]*\))/;

const violations = [];

for (const root of scanRoots) {
  for (const file of await collectFiles(root)) {
    const source = await readFile(file, 'utf8');
    const lines = source.split('\n');

    lines.forEach((line, index) => {
      const match = line.match(VALIDATE_ASSIGN);
      if (!match) return;
      const [, variable] = match;
      // 在声明之后的 10 行内查找该变量参与的条件判断
      const window = lines.slice(index + 1, index + 11).join('\n');
      const guardPattern = new RegExp(`\\bif\\s*\\([^)]*\\b${variable}\\b[^)]*\\)`);
      const guard = window.match(guardPattern);
      if (guard) {
        const rel = file.startsWith(appRoot)
          ? relative(appRoot, file).replaceAll('\\', '/')
          : relative(componentLibraryRoot, file).replaceAll('\\', '/');
        violations.push({
          file: rel,
          line: index + 1,
          detail: `validate() 结果被用于条件判断：${guard[0].trim()}`,
        });
      }
    });
  }
}

if (violations.length) {
  console.error('AntDV form.validate() 用法检查失败：');
  for (const violation of violations) {
    console.error(`- ${violation.file}:${violation.line} ${violation.detail}`);
  }
  console.error('\n请改为 try/catch：antdv 的 validate() 校验通过时 resolve 的是表单值（真值），校验失败才 reject。');
  process.exit(1);
}

console.log('AntDV form.validate() 用法检查通过：未发现以返回值做条件判断的写法。');
