#!/usr/bin/env node
/**
 * AntDV 弃用 API 门禁：只拦截 antdv-next 1.5.x 类型中明确标记 deprecated、
 * 或已确认会静默失效的旧 Arco 写法。这里保持组件级精确匹配，避免把业务 props 误报。
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const root = process.cwd();
const srcRoot = join(root, 'src');
const sourceExtensions = new Set(['.vue', '.ts', '.tsx']);

/**
 * key 是组件模板名；value 是不允许出现的属性和迁移提示。
 * 属性名同时兼容 camelCase / kebab-case。
 */
const deprecatedProps = {
  Divider: {
    'direction': 'Divider 使用 vertical（垂直分隔线）或 title-placement（标题位置）',
    'orientation="vertical"': 'Divider 使用 vertical',
    'orientation="horizontal"': 'Divider 默认即为水平，无需设置 orientation',
    'orientation="left"': 'Divider 标题位置使用 title-placement="left"',
    'orientation="right"': 'Divider 标题位置使用 title-placement="right"',
    'orientation="center"': 'Divider 标题位置使用 title-placement="center"',
    'orientation-margin': 'Divider 使用 styles.content.margin',
  },
  Card: {
    'bordered': 'Card 使用 variant="outlined" 或 variant="borderless"',
    'head-style': 'Card 使用 :styles="{ header: ... }"',
    'body-style': 'Card 使用 :styles="{ body: ... }"',
  },
  Tabs: {
    'tab-position': 'Tabs 使用 tab-placement',
    'destroy-inactive-tab-pane': 'Tabs 使用 destroy-on-hidden',
    'popup-class-name': 'Tabs 使用 :classes="{ popup: ... }"',
    'indicator-size': 'Tabs 使用 :indicator="{ size: ... }"',
  },
  Steps: {
    'direction': 'Steps 使用 orientation',
    'label-placement': 'Steps 使用 title-placement',
    'progress-dot': 'Steps 使用 type="dot"（自定义节点配合 icon-render）',
    'size="default"': 'Steps 使用 size="medium"',
  },
  Switch: {
    type: 'Switch 没有 type 形态；需要文案用 checked-children / un-checked-children',
  },
  Modal: {
    'visible': 'Modal 使用 open / update:open',
    'destroy-on-close': 'Modal 使用 destroy-on-hidden',
    'body-style': 'Modal 使用 :styles="{ body: ... }"',
    'mask-style': 'Modal 使用 :styles="{ mask: ... }"',
    'wrap-class-name': 'Modal 使用 root-class 或 :classes',
    'mask-closable': 'Modal 使用 :mask="{ closable: ... }"',
  },
  Drawer: {
    'visible': 'Drawer 使用 open / update:open',
    'destroy-on-close': 'Drawer 使用 destroy-on-hidden',
    'body-style': 'Drawer 使用 :styles="{ body: ... }"',
    'header-style': 'Drawer 使用 :styles="{ header: ... }"',
    'footer-style': 'Drawer 使用 :styles="{ footer: ... }"',
    'mask-closable': 'Drawer 使用 :mask="{ closable: ... }"',
  },
  Select: {
    'dropdown-class-name': 'Select 使用 :classes="{ popup: { root: ... } }"',
    'dropdown-match-select-width': 'Select 使用 popup-match-select-width',
    'dropdown-render': 'Select 使用 popup-render',
    'dropdown-style': 'Select 使用 :styles="{ popup: ... }"',
    'popup-class-name': 'Select 使用 :classes="{ popup: { root: ... } }"',
    'borderless': 'Select 使用 variant="borderless"',
  },
  TreeSelect: {
    'dropdown-class-name': 'TreeSelect 使用 :classes="{ popup: { root: ... } }"',
    'dropdown-match-select-width': 'TreeSelect 使用 popup-match-select-width',
    'dropdown-render': 'TreeSelect 使用 popup-render',
    'popup-class-name': 'TreeSelect 使用 :classes="{ popup: { root: ... } }"',
  },
  Cascader: {
    'dropdown-class-name': 'Cascader 使用 :classes="{ popup: { root: ... } }"',
    'dropdown-render': 'Cascader 使用 popup-render',
    'popup-class-name': 'Cascader 使用 :classes="{ popup: { root: ... } }"',
  },
  DatePicker: {
    'dropdown-class-name': 'DatePicker 使用 :classes="{ popup: { root: ... } }"',
    'dropdown-render': 'DatePicker 使用 popup-render',
    'popup-class-name': 'DatePicker 使用 :classes="{ popup: { root: ... } }"',
  },
  RangePicker: {
    'dropdown-class-name': 'RangePicker 使用 :classes="{ popup: { root: ... } }"',
    'dropdown-render': 'RangePicker 使用 popup-render',
    'popup-class-name': 'RangePicker 使用 :classes="{ popup: { root: ... } }"',
  },
};

/** Vue 会把 PascalCase 组件编译成多个可能的书写形态。 */
const tagAliases = new Map();
for (const component of Object.keys(deprecatedProps)) {
  tagAliases.set(`SpA${component}`, component);
  tagAliases.set(`sp-a-${component.toLowerCase()}`, component);
  tagAliases.set(`a-${component.toLowerCase()}`, component);
}

function walk(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) return walk(fullPath);
    return sourceExtensions.has(extname(fullPath)) ? [fullPath] : [];
  });
}

function findTagEnd(text, start) {
  let quote = '';
  for (let index = start; index < text.length; index += 1) {
    const char = text[index];
    if (quote) {
      if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'") quote = char;
    else if (char === '>') return index;
  }
  return -1;
}

function collectTags(text) {
  const tags = [];
  const componentPattern = [...tagAliases.keys()].map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  for (const match of text.matchAll(new RegExp(`<(${componentPattern})(?=[\\s/>])`, 'g'))) {
    const end = findTagEnd(text, match.index);
    if (end === -1) continue;
    tags.push({
      component: tagAliases.get(match[1]),
      start: match.index,
      raw: text.slice(match.index, end + 1),
    });
  }
  return tags;
}

const failures = [];

for (const file of walk(srcRoot)) {
  const relativeFile = relative(root, file).replaceAll('\\', '/');
  const text = readFileSync(file, 'utf8').replace(/<style[\s\S]*?<\/style>/g, (block) => block.replace(/[^\n]/g, ' '));
  const lineOf = (index) => text.slice(0, index).split('\n').length;

  for (const tag of collectTags(text)) {
    for (const [legacyProp, replacement] of Object.entries(deprecatedProps[tag.component])) {
      const attrName = legacyProp.replace(/(["'=]).*$/, '');
      const value = legacyProp.match(/=['"]([^'"]+)['"]/)?.[1];
      const escapedAttr = attrName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = value ? new RegExp(`(^|\\s):?${escapedAttr}=["']${value}["']`) : new RegExp(`(^|\\s):?${escapedAttr}(?=[\\s=/>])`);
      if (pattern.test(tag.raw)) {
        failures.push(`${relativeFile}:${lineOf(tag.start)} <SpA${tag.component}> 弃用/失效写法 ${legacyProp}；${replacement}`);
      }
    }
  }
}

if (failures.length) {
  console.error('AntDV 弃用 API 检查未通过：');
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log('AntDV 弃用 API 检查通过：Divider/Card/Tabs/Steps/Switch/Modal/Drawer/Select 系旧 API 为 0。');
