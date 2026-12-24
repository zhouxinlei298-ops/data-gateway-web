import dayjs from 'dayjs';

/**
 * 格式化时间
 * @param data
 * @param template 时间格式化模板
 */
export const formatDate = (data: any, template: string) => {
  return dayjs().format(template);
};
/**
 * 对象转map
 * @param data
 */
export const object2Map = (data: any) => {
  return new Map(Object.keys(data).map((key) => [key, data[key]]));
};

/**
 * 对象转map
 * @param map
 */
export const map2Object = (map: any) => {
  return [...map.entries()].reduce(
    // eslint-disable-next-line no-sequences,no-return-assign
    (obj, [key, value]) => ((obj[key] = value), obj),
    {},
  );
};

// 根据字段类型获取默认值
export const getDefaultValueByType = (fieldType: string, defaultValue?: any) => {
  if (defaultValue !== undefined) return defaultValue;

  switch (fieldType) {
    case 'switch':
      return true;
    case 'number':
      return 1;
    case 'decimal':
      return 1.0;
    case 'radio':
    case 'select':
    case 'select_tree':
      return null;
    default:
      return null;
  }
};

export const arrayRemove = (array: Array<any>, value: any) => {
  const index = array.indexOf(value); // 找到要移除元素的索引
  if (index !== -1) {
    array.splice(index, 1);
  }
};

/**
 * 安全的日期默认值解析器
 * 支持以下格式：
 * - 字符串日期: "2024-01-01", "2024-01-01 10:00:00"
 * - 相对日期: "today", "yesterday", "tomorrow"
 * - 偏移日期: "+7d" (7天后), "-1m" (1个月前), "+1y" (1年后)
 * - ISO 格式: "2024-01-01T00:00:00Z"
 *
 * @param defaultValue 默认值字符串
 * @param targetFormat 目标格式，默认 "YYYY-MM-DD"
 * @returns 格式化后的日期字符串
 */
export const parseDateDefaultValue = (defaultValue: any, targetFormat = 'YYYY-MM-DD'): string | null => {
  if (defaultValue === null || defaultValue === undefined) {
    return null;
  }

  // 如果已经是字符串且是有效日期格式，直接返回
  if (typeof defaultValue === 'string') {
    // 尝试直接解析为日期
    const parsed = dayjs(defaultValue);
    if (parsed.isValid()) {
      return parsed.format(targetFormat);
    }

    // 处理相对日期和偏移日期
    const lowerValue = defaultValue.toLowerCase().trim();

    // 特殊关键字
    const now = dayjs();
    switch (lowerValue) {
      case 'today':
      case 'now':
        return now.format(targetFormat);
      case 'yesterday':
        return now.subtract(1, 'day').format(targetFormat);
      case 'tomorrow':
        return now.add(1, 'day').format(targetFormat);
      case 'start_of_month':
        return now.startOf('month').format(targetFormat);
      case 'end_of_month':
        return now.endOf('month').format(targetFormat);
      case 'start_of_year':
        return now.startOf('year').format(targetFormat);
      case 'end_of_year':
        return now.endOf('year').format(targetFormat);
      default:
        // 继续处理偏移量或其他格式
        break;
    }

    // 处理偏移量: +7d, -1w, +3m, -1y 等
    const offsetMatch = lowerValue.match(/^([+-]?\d+)([dwmy])$/);
    if (offsetMatch) {
      const amount = parseInt(offsetMatch[1], 10);
      const unit = offsetMatch[2] as 'd' | 'w' | 'm' | 'y';
      const unitMap = { d: 'day', w: 'week', m: 'month', y: 'year' };
      // @ts-ignore
      return now.add(amount, unitMap[unit]).format(targetFormat);
    }
  }

  // 尝试解析为 Date 对象（仅用于向后兼容，但不推荐使用）
  if (defaultValue instanceof Date) {
    return dayjs(defaultValue).format(targetFormat);
  }

  // 无法解析，返回 null
  return null;
};
