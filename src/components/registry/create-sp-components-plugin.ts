/**
 * 组件注册插件工厂。只负责按表注册与注册前初始化，不感知具体业务组件。
 * 结构复制自 apollo-user-web，业务组件表由 data-gateway-web 自己提供。
 */
import type { App, Component } from 'vue';
import type { Router } from 'vue-router';
import { WRAPPED_SP_COMPONENTS } from './wrapped-component-names';

export interface SpComponentsPluginOptions {
  /** 组件库 AntDV 原生契约组件：组件库 dist 内部模板依赖这批全局名 */
  spaComponents?: Record<string, Component>;
  spComponents: Record<string, Component>;
  appComponents?: Record<string, Component>;
  setup: (app: App, context: { router: Router }) => void;
}

function assertRegistryContract(options: SpComponentsPluginOptions): void {
  if (!import.meta.env.DEV) return;

  const spNames = Object.keys(options.spComponents);
  const invalidSpNames = spNames.filter((name) => !/^Sp[A-Z]/.test(name));
  if (invalidSpNames.length) {
    console.warn(`[components] 组件库组件必须以 Sp* 注册：${invalidSpNames.join(', ')}`);
  }

  const missingWrapped = WRAPPED_SP_COMPONENTS.filter((name) => !spNames.includes(name));
  if (missingWrapped.length) {
    console.warn(`[components] 包装版组件未注册，依赖会丢失：${missingWrapped.join(', ')}`);
  }

  const appSpNames = Object.keys(options.appComponents ?? {}).filter((name) => /^Sp[A-Z]/.test(name));
  if (appSpNames.length) {
    console.warn(`[components] 应用自有组件不应占用 Sp* 命名空间：${appSpNames.join(', ')}`);
  }
}

export function createSpComponentsPlugin(options: SpComponentsPluginOptions) {
  return {
    install(app: App, context: { router: Router }) {
      assertRegistryContract(options);
      options.setup(app, context);

      const entries: Record<string, Component | undefined> = {
        ...options.spaComponents,
        ...options.appComponents,
        ...options.spComponents,
      };
      Object.entries(entries).forEach(([name, component]) => {
        if (component) app.component(name, component);
      });
    },
  };
}
