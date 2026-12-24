import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, extname, join, relative, resolve } from 'node:path';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(scriptDir, '..');
const componentLibraryRoot =
  process.env.SPARKZXL_COMPONENT_LIBRARY_ROOT || resolve(appRoot, '../../apollo-user-project/spark/sparkzxl-component-library');

// CI/Docker 构建上下文里没有相邻的组件库仓库：库源码不可用时降级为只扫应用侧，
// 库内部的图标单源约束由组件库自己的门禁负责。
const libraryUiSrc = join(componentLibraryRoot, 'packages/ui-components/src');
const hasLibrarySrc = existsSync(libraryUiSrc);
if (!hasLibrarySrc) {
  console.warn(`[check-sp-icon] 组件库源码不可用（${libraryUiSrc}），本次仅扫描应用侧 src。`);
}
const scanRoots = [join(appRoot, 'src'), ...(hasLibrarySrc ? [libraryUiSrc] : [])];

const allowedIconImportFiles = new Set([
  'packages/ui-components/src/components/SpIcon/icons.ts',
  'packages/ui-components/src/components/SpIcon/index.vue',
]);

const legacyIconTags = [/<icon-[a-z0-9-]+\b/g, /<CIcon\b/g, /<AppIcon\b/g, /<IconComponent\b/g];
const directIconImport = /from\s*['"]@ant-design\/icons-vue['"]/g;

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
    if (['.vue', '.ts', '.tsx'].includes(extname(entry.name))) files.push(fullPath);
  }
  return files;
}

function normalizeForAllowedCheck(file) {
  if (!file.startsWith(appRoot)) {
    return relative(componentLibraryRoot, file).replaceAll('\\', '/');
  }
  return relative(appRoot, file).replaceAll('\\', '/');
}

const violations = [];

for (const root of scanRoots) {
  for (const file of await collectFiles(root)) {
    const rel = normalizeForAllowedCheck(file);
    const source = await readFile(file, 'utf8');

    if (directIconImport.test(source) && !allowedIconImportFiles.has(rel)) {
      violations.push(`${rel}: 直接 import @ant-design/icons-vue；请通过 SpIcon 暴露的 name 使用图标`);
    }
    directIconImport.lastIndex = 0;

    for (const pattern of legacyIconTags) {
      pattern.lastIndex = 0;
      if (pattern.test(source)) {
        violations.push(`${rel}: 仍在使用旧图标标签；请统一改为 <SpIcon />`);
        break;
      }
    }
  }
}

const iconFontConfigFiles = [
  join(appRoot, 'src/config/setting.config.ts'),
  join(componentLibraryRoot, 'packages/ui-components/src/components/SpIcon/icons.ts'),
].filter((file) => existsSync(file));
const iconFontUrls = [];
for (const file of iconFontConfigFiles) {
  const source = await readFile(file, 'utf8');
  const match = source.match(/font_946821_[a-z0-9]+\.js/);
  if (match) iconFontUrls.push(match[0]);
}
if (new Set(iconFontUrls).size > 1) {
  violations.push(`iconfont 脚本地址不一致：${iconFontUrls.join(' vs ')}`);
}

if (violations.length) {
  console.error('SpIcon 单源检查失败：');
  for (const violation of violations) console.error(`- ${violation}`);
  process.exit(1);
}

console.log('SpIcon 单源检查通过：未发现绕过 SpIcon 的图标用法。');
