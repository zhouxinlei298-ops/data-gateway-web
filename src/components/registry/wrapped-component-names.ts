/**
 * 应用侧包装过的组件库组件名（唯一来源）。
 *
 * 这些组件必须由 registry 全局注册提供，不能被 Vite resolver 自动导入成基础版，
 * 否则会静默丢失应用默认依赖。Vite 配置直接引用本名单，避免两处漂移。
 */
export const WRAPPED_SP_COMPONENTS = ['SpEditForm', 'SpQueryForm', 'SpEditModal'] as const;

export type WrappedSpComponentName = (typeof WRAPPED_SP_COMPONENTS)[number];
