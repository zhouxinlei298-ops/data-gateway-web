#!/usr/bin/env node
/**
 * 组件命名门禁：业务代码只能用 `Sp*` 组件名（组件库命名契约）。
 *
 * 背景：组件库 2026-09-27 起对外只认 Sp 前缀（SFC 的 defineOptions name = 具名导出 = 全局注册名）。
 * 旧名（PTable / EditForm / SelectDS …）仍由组件库作为过渡别名导出，但**业务代码不得再使用**：
 * 一旦混用，新的应用（如 data-gateway-web）会照着旧名抄，命名再次分叉。
 * 详见 sparkzxl-component-library/specs/antdv-migration-playbook.md。
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const root = process.cwd();
const srcRoot = join(root, 'src');
const sourceExtensions = new Set(['.vue', '.ts', '.tsx']);

/** 旧名 → 现行 Sp 名 */
const legacyNames = {
  SvgIcon: 'SpSvgIcon',
  Number: 'SpNumber',
  Email: 'SpEmail',
  AceEditor: 'SpAceEditor',
  IconComponent: 'SpIconComponent',
  Chart: 'SpChart',
  Breadcrumb: 'SpBreadcrumb',
  PTable: 'SpTable',
  SelectDS: 'SpSelectDS',
  SelectTree: 'SpSelectTree',
  SelectAreaTree: 'SpSelectAreaTree',
  TreeOrg: 'SpTreeOrg',
  QueryForm: 'SpQueryForm',
  EditForm: 'SpEditForm',
  EditModal: 'SpEditModal',
  // 分片上传组件已由 ArcoUpload 更名（组件库 2026-09-27）：旧名与新名都指向 SpMultipartUpload
  ArcoUpload: 'SpMultipartUpload',
  MultipartUpload: 'SpMultipartUpload',
  ChunkUpload: 'SpChunkUpload',
  SelectCreate: 'SpSelectCreate',
  FileUpload: 'SpFileUpload',
  ImportModal: 'SpImportModal',
  StatusTag: 'SpStatusTag',
  CopyText: 'SpCopyText',
  EllipsisText: 'SpEllipsisText',
  DateText: 'SpDateText',
  EmptyState: 'SpEmptyState',
  DateMarkPicker: 'SpDateMarkPicker',
  DateMarkRangePicker: 'SpDateMarkRangePicker',
  EntityPicker: 'SpEntityPicker',
  EntityPickerModal: 'SpEntityPickerModal',
  CardSelect: 'SpCardSelect',
  MetaCard: 'SpMetaCard',
  GlobalLoadingOverlay: 'SpGlobalLoadingOverlay',
  // 应用内历史别名
  Upload: 'SpFileUpload',
  CIcon: 'SpIcon',
};

/** 例外：应用自己包装/注册的组件仍按 Sp 名使用，这里只校验「旧名不得出现」。 */
const namePattern = new RegExp(`^(?:${Object.keys(legacyNames).join('|')})$`);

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
  const text = readFileSync(file, 'utf8');
  const lines = text.split('\n');
  lines.forEach((line, index) => {
    // 只匹配「标签位置」上的旧名：<旧名 / </旧名 / <旧名>
    const tagHits = [...line.matchAll(/<\/?([A-Z][A-Za-z0-9]*)(?=[\s/>])/g)].map((m) => m[1]).filter((name) => namePattern.test(name));
    for (const name of new Set(tagHits)) {
      failures.push(`${rel}:${index + 1} 模板使用了旧组件名 <${name}>，请改用 <${legacyNames[name]}>`);
    }
  });

  for (const match of text.matchAll(/import\s*\{([\s\S]*?)\}\s*from\s*'@sparkzxl\/ui-components';/g)) {
    const names = match[1]
      .split(',')
      .map((item) =>
        item
          .trim()
          .split(/\s+as\s+/)[0]
          .trim(),
      )
      .filter(Boolean);
    const line = text.slice(0, match.index ?? 0).split('\n').length;
    for (const name of names) {
      if (namePattern.test(name)) {
        failures.push(`${rel}:${line} 从组件库导入了旧名 ${name}，请改用 ${legacyNames[name]}`);
      }
    }
  }
}

console.log('组件命名检查（Sp* 契约）：');
console.log(`  - 扫描范围：src/**（${[...sourceExtensions].join(' ')}）`);
console.log('  - 业务代码只允许 Sp* 组件名；旧名仅由组件库作为过渡别名保留');
if (failures.length) {
  console.error('\n发现旧组件名用法：');
  failures.forEach((line) => console.error(`  - ${line}`));
  process.exit(1);
}
console.log('组件命名检查通过。');
