/**
 * 性能监控与优化工具
 * 功能:
 * 1. Web Vitals 监控 (CLS, FID, LCP, FCP, TTFB)
 * 2. 资源加载监控
 * 3. 长任务监控
 * 4. 内存使用监控
 * 5. 性能指标上报
 */

// ============================================================================
// 类型定义
// ============================================================================

interface PerformanceMetric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  timestamp: number;
  url: string;
  userAgent: string;
}

// 扩展 window 性能 API 类型
interface MemoryInfo {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
}

interface PerformanceReport {
  metrics: PerformanceMetric[];
  navigationTiming: PerformanceNavigationTiming | null;
  resourceTiming: PerformanceResourceTiming[];
  longTasks: PerformanceEntry[];
  memory: MemoryInfo | null;
}

// ============================================================================
// Web Vitals 阈值配置
// ============================================================================

const VITAL_THRESHOLDS = {
  // Largest Contentful Paint (LCP) - 最大内容绘制
  LCP: { good: 2500, poor: 4000 },
  // First Input Delay (FID) - 首次输入延迟
  FID: { good: 100, poor: 300 },
  // Cumulative Layout Shift (CLS) - 累积布局偏移
  CLS: { good: 0.1, poor: 0.25 },
  // First Contentful Paint (FCP) - 首次内容绘制
  FCP: { good: 1800, poor: 3000 },
  // Time to First Byte (TTFB) - 首字节时间
  TTFB: { good: 800, poor: 1800 },
};

// ============================================================================
// 性能指标收集
// ============================================================================

/**
 * 评估性能等级
 */
const getRating = (name: string, value: number): 'good' | 'needs-improvement' | 'poor' => {
  const threshold = VITAL_THRESHOLDS[name as keyof typeof VITAL_THRESHOLDS];
  if (!threshold) return 'good';

  if (value <= threshold.good) return 'good';
  if (value <= threshold.poor) return 'needs-improvement';
  return 'poor';
};

/**
 * 收集 LCP (Largest Contentful Paint)
 */
const observeLCP = (): Promise<PerformanceMetric> => {
  return new Promise<PerformanceMetric>((resolve) => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '';

    if (!('PerformanceObserver' in window)) {
      resolve({ name: 'LCP', value: 0, rating: 'good', timestamp: Date.now(), url, userAgent });
      return;
    }

    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1] as any;
      const value = lastEntry?.startTime || 0;

      observer.disconnect();

      resolve({
        name: 'LCP',
        value: Math.round(value),
        rating: getRating('LCP', value),
        timestamp: Date.now(),
        url,
        userAgent,
      });
    });

    observer.observe({ entryTypes: ['largest-contentful-paint'] });

    // 超时处理
    setTimeout(() => {
      observer.disconnect();
      resolve({ name: 'LCP', value: 0, rating: 'poor', timestamp: Date.now(), url, userAgent });
    }, 10000);
  });
};

/**
 * 收集 FID (First Input Delay)
 */
const observeFID = (): Promise<PerformanceMetric> => {
  return new Promise<PerformanceMetric>((resolve) => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '';

    if (!('PerformanceObserver' in window)) {
      resolve({ name: 'FID', value: 0, rating: 'good', timestamp: Date.now(), url, userAgent });
      return;
    }

    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const firstEntry = entries[0] as any;
      const processingStart = firstEntry?.processingStart || 0;
      const startTime = firstEntry?.startTime || 0;
      const value = processingStart - startTime;

      observer.disconnect();

      resolve({
        name: 'FID',
        value: Math.round(value),
        rating: getRating('FID', value),
        timestamp: Date.now(),
        url,
        userAgent,
      });
    });

    observer.observe({ entryTypes: ['first-input'] });

    // 超时处理 (用户没有交互)
    setTimeout(() => {
      observer.disconnect();
    }, 30000);
  });
};

/**
 * 收集 CLS (Cumulative Layout Shift)
 */
const observeCLS = (): Promise<PerformanceMetric> => {
  return new Promise<PerformanceMetric>((resolve) => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '';

    if (!('PerformanceObserver' in window)) {
      resolve({ name: 'CLS', value: 0, rating: 'good', timestamp: Date.now(), url, userAgent });
      return;
    }

    let clsValue = 0;
    let sessionValue = 0;
    let sessionEntries: PerformanceEntry[] = [];

    const observer = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        const { hadRecentInput } = entry as any;
        if (!hadRecentInput) {
          const value = (entry as any).value || 0;
          sessionValue += value;
          sessionEntries.push(entry);

          if (sessionEntries.length >= 5 || sessionValue >= 0.05) {
            clsValue += sessionValue;
            sessionValue = 0;
            sessionEntries = [];
          }
        }
      });
    });

    observer.observe({ entryTypes: ['layout-shift'] });

    // 页面隐藏时上报
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        observer.disconnect();
        resolve({
          name: 'CLS',
          value: Number(clsValue.toFixed(4)),
          rating: getRating('CLS', clsValue),
          timestamp: Date.now(),
          url,
          userAgent,
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // 超时处理
    setTimeout(() => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      observer.disconnect();
      resolve({
        name: 'CLS',
        value: Number(clsValue.toFixed(4)),
        rating: getRating('CLS', clsValue),
        timestamp: Date.now(),
        url,
        userAgent,
      });
    }, 30000);
  });
};

/**
 * 收集 FCP (First Contentful Paint)
 */
const observeFCP = (): PerformanceMetric | null => {
  const paintEntries = performance.getEntriesByType('paint');
  const fcpEntry = paintEntries.find((entry) => entry.name === 'first-contentful-paint');

  if (!fcpEntry) return null;

  const value = fcpEntry.startTime;
  return {
    name: 'FCP',
    value: Math.round(value),
    rating: getRating('FCP', value),
    timestamp: Date.now(),
    url: window.location.href,
    userAgent: navigator.userAgent,
  };
};

/**
 * 收集 TTFB (Time to First Byte)
 */
const getTTFB = (): PerformanceMetric | null => {
  const navigationEntries = performance.getEntriesByType('navigation');
  const navigationEntry = navigationEntries[0] as any;

  if (!navigationEntry) return null;

  const value = navigationEntry.responseStart;
  return {
    name: 'TTFB',
    value: Math.round(value),
    rating: getRating('TTFB', value),
    timestamp: Date.now(),
    url: window.location.href,
    userAgent: navigator.userAgent,
  };
};

/**
 * 收集长任务
 */
const getLongTasks = (): PerformanceEntry[] => {
  if (!('PerformanceObserver' in window)) return [];

  const longTaskEntries = performance.getEntriesByType('longtask');
  return longTaskEntries || [];
};

/**
 * 收集资源加载时间
 */
const getResourceTiming = (): PerformanceResourceTiming[] => {
  const resourceEntries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];

  // 只返回耗时最长的前 20 个资源
  return resourceEntries
    .map((entry) => ({
      ...entry,
      duration: entry.duration,
    }))
    .sort((a, b) => b.duration - a.duration)
    .slice(0, 20);
};

/**
 * 获取内存使用情况
 */
const getMemoryInfo = (): MemoryInfo | null => {
  if ('memory' in performance) {
    return (performance as any).memory as MemoryInfo;
  }
  return null;
};

/**
 * 获取导航时间
 */
const getNavigationTiming = (): PerformanceNavigationTiming | null => {
  const navigationEntries = performance.getEntriesByType('navigation');
  return (navigationEntries[0] as PerformanceNavigationTiming) || null;
};

// ============================================================================
// 性能报告生成
// ============================================================================

/**
 * 收集所有性能指标
 */
export const collectMetrics = async (): Promise<PerformanceReport> => {
  // 并行收集异步指标
  const [lcp, fid, cls] = await Promise.all([observeLCP(), observeFID(), observeCLS()]);

  // 同步收集指标
  const fcp = observeFCP();
  const ttfb = getTTFB();
  const longTasks = getLongTasks();
  const resourceTiming = getResourceTiming();
  const memory = getMemoryInfo();
  const navigationTiming = getNavigationTiming();

  const metrics: PerformanceMetric[] = [lcp, fid, cls];
  if (fcp) metrics.push(fcp);
  if (ttfb) metrics.push(ttfb);

  return {
    metrics,
    navigationTiming,
    resourceTiming,
    longTasks,
    memory,
  };
};

/**
 * 生成性能报告
 */
export const generateReport = async (): Promise<string> => {
  const report = await collectMetrics();

  let html = `
    <div style="font-family: monospace; padding: 16px; background: #f5f5f5;">
      <h2>性能报告</h2>
      <h3>Web Vitals</h3>
      <table style="border-collapse: collapse;">
        <tr>
          <th style="border: 1px solid #ddd; padding: 8px;">指标</th>
          <th style="border: 1px solid #ddd; padding: 8px;">数值</th>
          <th style="border: 1px solid #ddd; padding: 8px;">评级</th>
        </tr>
  `;

  report.metrics.forEach((metric) => {
    let color = 'error';
    if (metric.rating === 'good') {
      color = 'success';
    } else if (metric.rating === 'needs-improvement') {
      color = 'warning';
    }
    html += `
      <tr>
        <td style="border: 1px solid #ddd; padding: 8px;">${metric.name}</td>
        <td style="border: 1px solid #ddd; padding: 8px;">${metric.value}</td>
        <td style="border: 1px solid #ddd; padding: 8px; color: ${color};">${metric.rating}</td>
      </tr>
    `;
  });

  html += `</table>`;

  if (report.memory) {
    html += `
      <h3>内存使用</h3>
      <ul>
        <li>已使用: ${(report.memory.usedJSHeapSize / 1024 / 1024).toFixed(2)} MB</li>
        <li>总分配: ${(report.memory.totalJSHeapSize / 1024 / 1024).toFixed(2)} MB</li>
        <li>限制: ${(report.memory.jsHeapSizeLimit / 1024 / 1024).toFixed(2)} MB</li>
      </ul>
    `;
  }

  if (report.longTasks.length > 0) {
    html += `<h3>长任务 (${report.longTasks.length} 个)</h3><ul>`;
    report.longTasks.forEach((task) => {
      html += `<li>${task.name}: ${task.duration.toFixed(2)}ms</li>`;
    });
    html += `</ul>`;
  }

  if (report.resourceTiming.length > 0) {
    html += `<h3>慢速资源 (Top 10)</h3><table>`;
    html += `<tr><th>资源</th><th>耗时</th></tr>`;
    report.resourceTiming.slice(0, 10).forEach((resource) => {
      html += `<tr><td>${resource.name}</td><td>${resource.duration.toFixed(2)}ms</td></tr>`;
    });
    html += `</table>`;
  }

  html += `</div>`;

  return html;
};

/**
 * 上报性能数据
 */
export const reportMetrics = async (endpoint?: string) => {
  const report = await collectMetrics();

  if (endpoint) {
    // 上报到服务器
    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(report),
    }).catch(() => {
      // 忽略上报错误
    });
  }

  // 打印到控制台
  // eslint-disable-next-line no-console
  console.group('📊 性能指标');
  report.metrics.forEach((metric) => {
    let emoji = '❌';
    if (metric.rating === 'good') {
      emoji = '✅';
    } else if (metric.rating === 'needs-improvement') {
      emoji = '⚠️';
    }
    // eslint-disable-next-line no-console
    console.log(`${emoji} ${metric.name}:`, metric.value, `(${metric.rating})`);
  });
  if (report.memory) {
    // eslint-disable-next-line no-console
    console.log('💾 内存使用:', `${(report.memory.usedJSHeapSize / 1024 / 1024).toFixed(2)} MB`);
  }
  if (report.longTasks.length > 0) {
    // eslint-disable-next-line no-console
    console.warn('🐌 长任务:', report.longTasks.length, '个');
  }
  // eslint-disable-next-line no-console
  console.groupEnd();

  return report;
};

// ============================================================================
// 性能优化建议
// ============================================================================

/**
 * 分析性能问题并给出建议
 */
export const analyzePerformance = (report: PerformanceReport): string[] => {
  const suggestions: string[] = [];

  report.metrics.forEach((metric) => {
    switch (metric.name) {
      case 'LCP':
        if (metric.rating !== 'good') {
          suggestions.push('LCP 过大: 考虑优化关键资源加载、使用预加载、减少服务端响应时间');
        }
        break;
      case 'FID':
        if (metric.rating !== 'good') {
          suggestions.push('FID 过大: 减少JavaScript执行时间、拆分长任务、优化事件处理');
        }
        break;
      case 'CLS':
        if (metric.rating !== 'good') {
          suggestions.push('CLS 过大: 为图片和视频设置尺寸、避免插入内容、使用CSS transform动画');
        }
        break;
      case 'FCP':
        if (metric.rating !== 'good') {
          suggestions.push('FCP 过大: 减少渲染阻塞资源、优化CSS和JS加载');
        }
        break;
      default:
        break;
    }
  });

  if (report.longTasks.length > 5) {
    suggestions.push('长任务过多: 考虑使用 Web Workers、代码分割、懒加载');
  }

  if (report.memory) {
    const usageRatio = report.memory.usedJSHeapSize / report.memory.jsHeapSizeLimit;
    if (usageRatio > 0.8) {
      suggestions.push('内存使用率过高: 检查内存泄漏、优化数据结构、清理不再使用的引用');
    }
  }

  return suggestions;
};

// ============================================================================
// 性能初始化
// ============================================================================

/**
 * 初始化性能监控
 */
export const initPerformanceMonitoring = (options?: { reportUrl?: string; autoReport?: boolean; reportInterval?: number }) => {
  const { reportUrl, autoReport = true, reportInterval = 30000 } = options || {};

  // 页面加载完成后收集指标
  if (document.readyState === 'complete') {
    setTimeout(() => {
      reportMetrics(reportUrl).then((report) => {
        const suggestions = analyzePerformance(report);
        if (suggestions.length > 0) {
          // eslint-disable-next-line no-console
          console.group('💡 优化建议');
          suggestions.forEach((s) => {
            // eslint-disable-next-line no-console
            console.log(s);
          });
          // eslint-disable-next-line no-console
          console.groupEnd();
        }
      });
    }, 1000);
  } else {
    window.addEventListener('load', () => {
      setTimeout(() => {
        reportMetrics(reportUrl).then((report) => {
          const suggestions = analyzePerformance(report);
          if (suggestions.length > 0) {
            // eslint-disable-next-line no-console
            console.group('💡 优化建议');
            suggestions.forEach((s) => {
              // eslint-disable-next-line no-console
              console.log(s);
            });
            // eslint-disable-next-line no-console
            console.groupEnd();
          }
        });
      }, 1000);
    });
  }

  // 定期上报
  if (autoReport && reportInterval > 0) {
    setInterval(() => {
      reportMetrics(reportUrl);
    }, reportInterval);
  }

  // 页面卸载时上报
  window.addEventListener('beforeunload', () => {
    if (reportUrl && 'sendBeacon' in navigator) {
      collectMetrics().then((reportData) => {
        const blob = new Blob([JSON.stringify(reportData)], { type: 'application/json' });
        navigator.sendBeacon(reportUrl, blob);
      });
    }
  });
};

// ============================================================================
// 性能 API 封装
// ============================================================================

/**
 * 测量函数执行时间
 */
export const measureFn = async <T>(name: string, fn: () => T | Promise<T>): Promise<T> => {
  const start = performance.now();
  try {
    const result = await fn();
    const duration = performance.now() - start;
    // eslint-disable-next-line no-console
    console.log(`⏱️ ${name}: ${duration.toFixed(2)}ms`);
    return result;
  } catch (error) {
    const duration = performance.now() - start;
    // eslint-disable-next-line no-console
    console.error(`❌ ${name} 失败 (${duration.toFixed(2)}ms):`, error);
    throw error;
  }
};

/**
 * 标记性能时间点
 */
export const mark = (name: string) => {
  if ('performance' in window && 'mark' in performance) {
    performance.mark(name);
  }
};

/**
 * 测量两个标记之间的时间
 */
export const measure = (name: string, startMark: string, endMark?: string): number => {
  if ('performance' in window && 'measure' in performance) {
    try {
      performance.measure(name, startMark, endMark);
      const measureEntry = performance.getEntriesByName(name)[0];
      // eslint-disable-next-line no-console
      console.log(`⏱️ ${name}: ${measureEntry.duration.toFixed(2)}ms`);
      return measureEntry.duration;
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn(`无法测量 ${name}:`, e);
    }
  }
  return 0;
};

// ============================================================================
// 导出默认对象
// ============================================================================

export default {
  collectMetrics,
  generateReport,
  reportMetrics,
  analyzePerformance,
  initPerformanceMonitoring,
  measureFn,
  mark,
  measure,
};
