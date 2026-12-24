declare module '*.vue' {
  import { DefineComponent } from 'vue';

  const component: DefineComponent<object, object, any>;
  export default component;
}

interface ImportMetaEnv {
  /** 系统名称 */
  VITE_APP_TITLE: string;
  /** 环境 */
  NODE_ENV: string;
  /** 应用端口 */
  VITE_APP_PORT: number;
  /** API 基础路径 */
  VITE_APP_BASE_API: string;
  /** 代理地址 */
  VITE_APP_API_URL: string;
  /** 打包地址 */
  VITE_OUT_DIR: string;
  /** 是否生产环境 */
  PROD: boolean;
  /** 是否开发环境 */
  DEV: boolean;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module '*.svg' {
  const src: string;
  export default src;
}

declare module '*.svg?url' {
  const src: string;
  export default src;
}

declare module '*.png' {
  const src: string;
  export default src;
}

declare module '*.jpg' {
  const src: string;
  export default src;
}

declare module '*.jpeg' {
  const src: string;
  export default src;
}

declare module '*.gif' {
  const src: string;
  export default src;
}
