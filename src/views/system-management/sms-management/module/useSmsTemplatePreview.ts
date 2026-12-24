import { computed, toValue, type MaybeRefOrGetter } from 'vue';

export type SmsTemplateVariable = {
  key: string;
  name: string;
  raw: string;
  type: string;
  sample: string;
  index: number;
  source: 'named' | 'positional';
};

const placeholderPattern = /\$\{([^{}]+)\}|\{([^{}]*)\}/g;

const inferVariable = (name: string, before: string, after: string) => {
  if (name && /(^|_)code$/i.test(name)) {
    return { type: '验证码', sample: '482916' };
  }
  if (/amount|price|money|fee|balance|count|num|number|quantity|days|hours|score|rate/i.test(name)) {
    return { type: '数字', sample: '128' };
  }
  if (/date|time|deadline|expire/i.test(name)) {
    return { type: '日期', sample: '2026-12-06' };
  }
  if (/phone|mobile|tel|receiver/i.test(name)) {
    return { type: '手机号', sample: '138****0000' };
  }
  if (name && /systemName/i.test(name)) {
    return { type: '文本', sample: '数据网关' };
  }
  if (name && /projectName/i.test(name)) {
    return { type: '文本', sample: '示例项目' };
  }
  if (name && /title|name/i.test(name)) {
    return { type: '文本', sample: '示例内容' };
  }
  if (/【\s*$/.test(before) || /^\s*】/.test(after)) {
    return { type: '签名', sample: 'Apollo 短信' };
  }
  if (/验证码[是为]?\s*$/.test(before)) {
    return { type: '验证码', sample: '482916' };
  }
  return { type: name ? '文本' : '占位值', sample: '示例值' };
};

export function useSmsTemplatePreview(source: MaybeRefOrGetter<string>) {
  const contentTemplate = computed(() => toValue(source) || '');

  const placeholderOccurrences = computed<SmsTemplateVariable[]>(() => {
    const occurrences: SmsTemplateVariable[] = [];
    let positionalIndex = 0;
    for (const match of contentTemplate.value.matchAll(placeholderPattern)) {
      const name = (match[1] || match[2] || '').trim();
      const index = match.index ?? 0;
      const positional = !name;
      if (positional) {
        positionalIndex += 1;
      }
      const before = contentTemplate.value.slice(Math.max(0, index - 8), index);
      const after = contentTemplate.value.slice(index + match[0].length, index + match[0].length + 8);
      const inferred = inferVariable(name, before, after);
      occurrences.push({
        key: positional ? `positional-${positionalIndex}` : `named-${name}`,
        name,
        raw: match[0],
        type: inferred.type,
        sample: inferred.sample,
        index,
        source: positional ? 'positional' : 'named',
      });
    }
    return occurrences;
  });

  const renderedContent = computed(() =>
    contentTemplate.value.replace(placeholderPattern, (raw, _dollarName: string, _braceName: string, offset: number) => {
      const variable = placeholderOccurrences.value.find((item) => item.index === offset);
      return variable?.sample || raw;
    }),
  );

  return {
    contentTemplate,
    renderedContent,
  };
}
