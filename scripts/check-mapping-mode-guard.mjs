#!/usr/bin/env node

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const sourceRoot = join(projectRoot, 'src');
const checkedExtensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.vue', '.json', '.map']);
const ignoredDirectories = new Set(['node_modules', 'dist', '.git']);
const mappingModes = ['SOURCE_VALUE', 'STATIC_VALUE', 'VALUE_MAPPING', 'ADVANCED'].join('|');

const rules = [
  {
    name: 'mapping-mode-direct-comparison',
    pattern: new RegExp(
      `(?:\\b[\\w$]+\\.)?mappingMode\\s*(?:===|!==|==|!=)\\s*['"](?:${mappingModes})['"]|['"](?:${mappingModes})['"]\\s*(?:===|!==|==|!=)\\s*(?:\\b[\\w$]+\\.)?mappingMode`,
    ),
    message: 'MappingMode capability checks must use MappingModeCapability/supportsXxx helpers instead of direct mode comparisons.',
  },
  {
    name: 'old-system-rule-route',
    pattern: /system-management\/(?:mapping-rule-management|mapping-rule-template-management|value-mapping-management)/,
    message: 'Rule pages must stay under rule-management; system-management rule/value mapping routes are deprecated.',
  },
  {
    name: 'old-system-value-mapping-locale',
    pattern: /menu\.system_management\.value_mapping_manage/,
    message: 'Value mapping menu locale belongs to menu.rule_management.value_mapping_manage.',
  },
];

function listFiles(directory) {
  return readdirSync(directory).flatMap((entry) => {
    if (ignoredDirectories.has(entry)) {
      return [];
    }

    const path = join(directory, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) {
      return listFiles(path);
    }
    if (!checkedExtensions.has(extname(path))) {
      return [];
    }
    return [path];
  });
}

const violations = [];

for (const file of listFiles(sourceRoot)) {
  const content = readFileSync(file, 'utf8');
  const lines = content.split(/\r?\n/);
  lines.forEach((line, index) => {
    rules.forEach((rule) => {
      if (rule.pattern.test(line)) {
        violations.push({
          file: relative(projectRoot, file),
          line: index + 1,
          rule: rule.name,
          message: rule.message,
          source: line.trim(),
        });
      }
    });
  });
}

if (violations.length) {
  console.error('Mapping mode guard failed:');
  violations.forEach((violation) => {
    console.error(`- ${violation.file}:${violation.line} [${violation.rule}] ${violation.message}`);
    console.error(`  ${violation.source}`);
  });
  process.exit(1);
}

console.log('Mapping mode guard passed.');
