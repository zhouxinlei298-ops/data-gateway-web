#!/usr/bin/env node
/**
 * AntDV 语义门禁：拦「props 存在但语义与 Arco 不同」的用法。
 *
 * 背景：Arco → AntDV 迁移后，类型检查只能证明「prop 名存在」，证明不了语义一致。本轮实测踩到的三类：
 * 1. `a-radio-group` / `a-radio` / `a-checkbox` 的 `@change` 回传的是**事件对象**（`event.target.value` /
 *    `event.target.checked`），Arco 直接回传值 —— 把第一个参数当值用会把 `"[object Object]"` 写进表单
 *    （实测保存草稿的请求体里出现 `"radius":"[object Object]"`）。
 * 2. `a-date-picker` / `a-range-picker` / `a-time-picker` 不写 `value-format` 时模型里是 **Dayjs 对象**，
 *    Arco 时代是 Date；提交时 `String(dayjs)` 会把 `Sat Sep 27 2026 00:00:00 GMT+0800` 发给后端。
 * 3. `a-tag` 的 `color` 只认 AntDV 预设（blue/purple/cyan/green/magenta/pink/red/orange/yellow/volcano/
 *    geekblue/lime/gold）与状态色（success/processing/error/default/warning）；Arco 的 `gray` / `orangered` /
 *    `arcoblue` 会被当成**CSS 颜色**直接铺成背景（网页里白字深底，暗色模式不跟随）。
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const root = process.cwd();
const srcRoot = join(root, 'src');
const sourceExtensions = new Set(['.vue', '.ts', '.tsx']);

/** AntDV Tag 合法取值 */
const tagColors = new Set([
  'blue',
  'purple',
  'cyan',
  'green',
  'magenta',
  'pink',
  'red',
  'orange',
  'yellow',
  'volcano',
  'geekblue',
  'lime',
  'gold',
  'success',
  'processing',
  'error',
  'default',
  'warning',
]);

/** Arco 调色板里存在、AntDV 不认的色名 */
const arcoOnlyColors = ['arcoblue', 'orangered', 'pinkpurple', 'gray'];

/**
 * Arco 有、AntDV 没有（或改名）的 prop：类型检查不会报错，运行期静默失效（属性会落到 DOM 上但组件不读）。
 * 只列「踩过/确认过」的，值是 AntDV 的替代方案。
 */
const arcoOnlyProps = {
  'show-colon': 'colon（Form Item）',
  'show-text': 'show-info（Progress）',
  'text-inside': 'AntDV Progress 无此属性，用 type="line" + size 控制',
  'allow-search': 'show-search（Select）',
  'show-page-size': 'show-size-changer（Pagination）',
  'droplist': 'overlay / menu（Dropdown）',
  'ok-loading': 'confirm-loading（Modal）',
  'cancel-loading': 'AntDV 无对应，用 @cancel 自行控制',
  'on-before-ok': 'AntDV 无对应，用 @ok 返回 Promise',
  'on-before-cancel': 'AntDV 无对应，用 @cancel',
  'virtual-list-props': 'AntDV Table 无虚拟滚动',
  'scrollbar': 'AntDV Table 无自定义滚动条（SpTable 的 scrollbar 是组件库保留的兼容 prop）',
};

/** 事件对象语义的组件（`@change` 的第一个参数不是值） */
const eventChangeComponents = ['a-radio-group', 'a-radio-\b', 'a-checkbox-\b'];
/** 需要 value-format 的日期组件（否则 Dayjs 直接进模型） */
const dateComponents = ['a-date-picker', 'a-range-picker', 'a-time-picker'];

/**
 * 输入长度语义契约：
 * - SpAInput / SpAInputPassword / SpAInputSearch / SpATextarea 由组件库 inputContract
 *   吸收 antdv-next 的全小写 maxlength，宿主统一写 max-length / show-count。
 * - 直接使用 antdv-next 原生输入组件时才允许 maxlength；show-word-limit 两层都不接受。
 */
const spaInputLengthComponents = ['SpAInput', 'SpAInputPassword', 'SpAInputSearch', 'SpATextarea'];
const rawInputLengthComponents = ['a-input', 'a-input-password', 'a-input-search', 'a-textarea', 'a-input-textarea'];
const spaInputLengthProps = {
  'maxlength': 'max-length',
  'show-word-limit': 'show-count',
};
const rawInputLengthProps = {
  'max-length': 'maxlength',
  'show-word-limit': 'show-count',
};

function walk(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) return walk(fullPath);
    return sourceExtensions.has(extname(fullPath)) ? [fullPath] : [];
  });
}

const lineOf = (text, index) => text.slice(0, index).split('\n').length;
const failures = [];

/**
 * 取出所有 <tag ...> 开标签（支持跨行）。
 * 注意：不能用 indexOf('>') 找标签结尾——属性值里的箭头函数 `(v) => ...` 会带 `>`，
 * 必须按引号状态扫描（本轮就被这个坑骗过一次：radio 的 @change 没被检出）。
 */
function findTagEnd(text, start) {
  let quote = '';
  for (let i = start; i < text.length; i += 1) {
    const char = text[i];
    if (quote) {
      if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'") quote = char;
    else if (char === '>') return i;
  }
  return -1;
}

function collectTags(text, tagNames) {
  const tags = [];
  for (const name of tagNames) {
    // 用 (?=[\s/>]) 而不是 \b：否则 <a-radio 会匹配到 <a-radio-group / <a-radio-button
    const re = new RegExp(`<${name}(?=[\\s/>])`, 'g');
    for (const match of text.matchAll(re)) {
      const end = findTagEnd(text, match.index);
      if (end === -1) continue;
      tags.push({ name, start: match.index, end, raw: text.slice(match.index, end + 1) });
    }
  }
  return tags;
}

/** 去掉 <style> 段，避免把 CSS 里的颜色误判成组件用法 */
function stripStyleBlocks(text) {
  return text.replace(/<style[\s\S]*?<\/style>/g, (block) => block.replace(/[^\n]/g, ' '));
}

for (const file of walk(srcRoot)) {
  const rel = relative(root, file).replaceAll('\\', '/');
  const raw = readFileSync(file, 'utf8');
  const text = stripStyleBlocks(raw);

  // 1) radio / checkbox 的 @change 不能把首个参数当值
  for (const tag of collectTags(text, eventChangeComponents)) {
    for (const binding of tag.raw.matchAll(/@change="([^"]+)"/g)) {
      const handler = binding[1].trim();
      // `(event) => ...` / `$event => ...`：只用单参数且没有访问 .target 时，几乎必然是把事件当值用
      const arrow = handler.match(/^\(\s*([A-Za-z_$][\w$]*)\s*\)\s*=>|^([A-Za-z_$][\w$]*)\s*=>/);
      if (!arrow) continue;
      const param = arrow[1] || arrow[2];
      if (!param || handler.includes(`${param}.target`)) continue;
      failures.push(
        `${rel}:${lineOf(text, tag.start)} <${tag.name}> 的 @change 收到的是事件对象，` +
          `请改用 (\$event) => handler(\$event.target.value) 这类写法（当前：${handler}）`,
      );
    }
  }

  // 2) 日期/时间组件必须声明 value-format，避免 Dayjs 进模型
  for (const tag of collectTags(text, dateComponents)) {
    if (/\bvalue-format\b|\b:value-format\b/.test(tag.raw)) continue;
    failures.push(`${rel}:${lineOf(text, tag.start)} <${tag.name}> 未声明 value-format，模型会拿到 Dayjs 对象（提交前需格式化）`);
  }

  // 3) a-tag 的颜色必须是 AntDV 预设/状态色
  for (const tag of collectTags(text, ['a-tag'])) {
    for (const color of tag.raw.matchAll(/(?<!:)color="([^"]+)"/g)) {
      const value = color[1].trim();
      if (/[{}$#]/.test(value)) continue; // 动态绑定/自定义色值交给研发判断
      if (!tagColors.has(value)) {
        failures.push(`${rel}:${lineOf(text, tag.start)} <a-tag color="${value}"> 不是 AntDV 预设色（会被当成 CSS 颜色直接铺底）`);
      }
    }
  }
  for (const name of arcoOnlyColors) {
    const re = new RegExp(`['"]${name}['"]`, 'g');
    for (const match of text.matchAll(re)) {
      failures.push(`${rel}:${lineOf(text, match.index ?? 0)} 使用了 Arco 专有色名 '${name}'，AntDV 请用预设色（中性标签用 'default'）`);
    }
  }

  // 3.5) a-tag color="green" 读的是 AntDV 硬编码 preset palette（#52C41A seed），
  //      不走 colorSuccess token。项目约定成功态统一用 color="success"（受 design-tokens 控制）。
  {
    const greenRe = /color="green"|color='green'|color:\s*'green'|color:\s*"green"|\?\s*'green'\s*:/g;
    for (const match of text.matchAll(greenRe)) {
      failures.push(
        `${rel}:${lineOf(text, match.index ?? 0)} 使用了 color green（AntDV 硬编码 preset 色板，不受 design-tokens 控制），请改用 'success'`,
      );
    }
  }

  // 3.6) Form label 只写语义文本，冒号由 AntDV Form 的 colon 渲染；手写冒号会让来源分成两套。
  for (const tag of collectTags(text, ['a-form-item'])) {
    for (const label of tag.raw.matchAll(/\blabel="([^"]+)"/g)) {
      if (/[：:]\s*$/.test(label[1])) {
        failures.push(`${rel}:${lineOf(text, tag.start)} <a-form-item> 的 label 不要手写冒号，AntDV 会按 colon 统一渲染`);
      }
    }
    if (/(?<![:\w-])prop(?=[\s=/>])/.test(tag.raw)) {
      failures.push(`${rel}:${lineOf(text, tag.start)} <a-form-item> 使用了 Arco/Element 的 prop，AntDV 用 name`);
    }
  }

  // 4) a-* 组件上不能出现 Arco 专有 prop / Arco 状态值（类型检查不报错，运行期静默失效）
  for (const match of text.matchAll(/<a-[a-z0-9-]+(?=[\s/>])/g)) {
    const end = findTagEnd(text, match.index);
    if (end === -1) continue;
    const tag = { name: match[0].slice(1), start: match.index, raw: text.slice(match.index, end + 1) };
    for (const [prop, replacement] of Object.entries(arcoOnlyProps)) {
      const re = new RegExp(`(^|\\s):?${prop}(?=[\\s=/>])`);
      if (re.test(tag.raw)) {
        failures.push(`${rel}:${lineOf(text, tag.start)} <${tag.name}> 使用了 Arco 专有 prop ${prop}，AntDV 用 ${replacement}`);
      }
    }
    for (const status of tag.raw.matchAll(/(?<!:)status="(danger|success|warning)"/g)) {
      failures.push(
        `${rel}:${lineOf(text, tag.start)} <${tag.name}> 的 status="${status[1]}" 是 Arco 取值，AntDV 用 error/warning（Input/Select 系）`,
      );
    }
    // a-progress：AntDV 的 percent 是 0-100，Arco 是 0-1；出现「/ 100」或 0.x 字面量基本就是把 0-1 语义带过来了
    if (tag.name === 'a-progress') {
      for (const percent of tag.raw.matchAll(/:percent="([^"]+)"/g)) {
        const expression = percent[1].trim();
        if (/\/\s*100\b/.test(expression) || /^0?\.\d+$/.test(expression)) {
          failures.push(
            `${rel}:${lineOf(text, tag.start)} <a-progress> 的 percent="${expression}" 疑似 Arco 的 0-1 语义；` +
              'AntDV 是 0-100，应传原始百分数（不要 /100，或改成 *100）',
          );
        }
      }
    }
  }

  // 7) Button 的 color 必须与 variant 同时出现：antdv-next 只有同时收到这组 props 才生效，
  // 保留旧 type 或缺少 variant 时 color 会被静默忽略，行内主色文字按钮会回退成默认文字色。
  for (const tag of collectTags(text, ['SpAButton', 'sp-a-button', 'a-button'])) {
    if (/(?<![:\w-])type=['"]primary['"]/.test(tag.raw)) {
      failures.push(
        `${rel}:${lineOf(text, tag.start)} <${tag.name}> 使用了旧写法 type="primary"；` +
          '项目统一使用原生 color + variant 语义，默认实体按钮请用 color="primary" variant="solid"',
      );
    }
    const hasColor = /(^|\s):?color(?=[\s=/>])/.test(tag.raw);
    const hasVariant = /(^|\s):?variant(?=[\s=/>])/.test(tag.raw);
    if (hasColor && !hasVariant) {
      failures.push(
        `${rel}:${lineOf(text, tag.start)} <${tag.name}> 使用了 color 但缺少 variant；` +
          'AntDV 只有 color + variant 同时存在时才生效。主色文字按钮请用 color="primary" variant="text"',
      );
    }
  }

  // 8) 输入长度属性必须遵守组件库语义契约；框架词只能出现在裸 antdv-next 组件上。
  for (const tag of collectTags(text, [...spaInputLengthComponents, ...rawInputLengthComponents])) {
    const isSpa = spaInputLengthComponents.includes(tag.name);
    const rule = isSpa ? spaInputLengthProps : rawInputLengthProps;
    for (const [prop, replacement] of Object.entries(rule)) {
      if (!new RegExp(`(^|\\s):?${prop}(?=[\\s=/>])`).test(tag.raw)) continue;
      const scope = isSpa ? '组件库语义契约要求' : 'antdv-next 原生组件要求';
      failures.push(`${rel}:${lineOf(text, tag.start)} <${tag.name}> 使用了 prop ${prop}，${scope} ${replacement}`);
    }
  }
}

console.log('AntDV 语义检查：');
console.log(
  '  - radio/checkbox @change 必须按事件对象取值；日期组件必须声明 value-format；a-tag 颜色必须是 AntDV 预设；form label 冒号由 colon 统一；Button 的 color 必须与 variant 同时使用；SpA 输入长度用 max-length/show-count（裸 a-input 才用 maxlength）',
);
if (failures.length) {
  console.error('\n发现与 AntDV 语义不符的用法：');
  failures.forEach((line) => console.error(`  - ${line}`));
  process.exit(1);
}
console.log('AntDV 语义检查通过。');
