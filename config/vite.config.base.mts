import vue from '@vitejs/plugin-vue';
import vueJsx from '@vitejs/plugin-vue-jsx';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import svgLoader from 'vite-svg-loader';
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons';
import { AntdvNextResolver } from '@antdv-next/auto-import-resolver';
import AutoImport from 'unplugin-auto-import/vite';
import Components from 'unplugin-vue-components/vite';
import type { ComponentResolver } from 'unplugin-vue-components/types';
import { WRAPPED_SP_COMPONENTS } from '../src/components/registry/wrapped-component-names';

// .mts 以 ESM 加载，没有 __dirname 全局，从模块 URL 推导配置目录。
const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * 业务侧包装过的组件必须走全局注册表，避免 resolver 导入基础版后丢失应用依赖。
 */
const appRegisteredSpComponents = new Set<string>(WRAPPED_SP_COMPONENTS);

// 本地 link 的组件库 dist 仍会从自身目录解析 peer dependencies。这里强制所有框架运行时
// 使用宿主应用单例，避免出现两份 Vue：否则 dist 里的 watch/onMounted/resolveComponent
// 找不到应用渲染上下文，SelectDS 等组件会表现为不发起请求、SpA* 组件解析失败。
const appModule = (modulePath: string) => resolve(__dirname, '../node_modules', modulePath);
const appRuntimeAliases = [
  {
    find: /^vue$/,
    replacement: `${appModule('vue')}/dist/vue.esm-bundler.js`,
  },
  {
    find: /^vue\//,
    replacement: `${appModule('vue')}/`,
  },
  {
    find: /^dayjs$/,
    replacement: appModule('dayjs'),
  },
  {
    find: /^dayjs\//,
    replacement: `${appModule('dayjs')}/`,
  },
  {
    find: /^antdv-next$/,
    replacement: appModule('antdv-next'),
  },
  {
    find: /^antdv-next\//,
    replacement: `${appModule('antdv-next')}/`,
  },
  {
    find: /^@antdv-next\/icons$/,
    replacement: appModule('@antdv-next/icons'),
  },
  {
    find: /^@antdv-next\/icons\//,
    replacement: `${appModule('@antdv-next/icons')}/`,
  },
  {
    find: /^@vueuse\/core$/,
    replacement: appModule('@vueuse/core'),
  },
  {
    find: /^@vueuse\/core\//,
    replacement: `${appModule('@vueuse/core')}/`,
  },
  {
    find: /^vue-echarts$/,
    replacement: appModule('vue-echarts'),
  },
  {
    find: /^vue3-ace-editor$/,
    replacement: appModule('vue3-ace-editor'),
  },
  {
    find: /^vue3-tree-org$/,
    replacement: appModule('vue3-tree-org'),
  },
  {
    find: /^echarts$/,
    replacement: appModule('echarts'),
  },
  {
    find: /^echarts\//,
    replacement: `${appModule('echarts')}/`,
  },
  {
    find: /^ace-builds$/,
    replacement: `${appModule('ace-builds')}/src-noconflict/ace`,
  },
  {
    find: /^ace-builds\//,
    replacement: `${appModule('ace-builds')}/`,
  },
];

// AntdvNextResolver 1.2.0 用普通对象查表，constructor/toString 等标识符会命中
// Object.prototype 并返回原生函数。其官方 exclude 在查表前执行，这里直接排除这些原型名。
const antdvNextProtectedNames = [...Object.getOwnPropertyNames(Object.prototype), '__proto__'] as const;

const antdvNextResolver = () => AntdvNextResolver({ exclude: antdvNextProtectedNames });

const spComponentResolver: ComponentResolver = {
  type: 'component',
  resolve(name) {
    if (!name.startsWith('Sp') || appRegisteredSpComponents.has(name)) return undefined;
    return { name, from: '@sparkzxl/ui-components' };
  },
};

export default defineConfig({
  base: '/',
  publicDir: 'public',
  plugins: [
    vue(),
    vueJsx(),
    svgLoader({ svgoConfig: {} }),
    createSvgIconsPlugin({
      iconDirs: [resolve(__dirname, '../src/assets/icons')],
      symbolId: 'icon-[dir]-[name]',
    }),
    AutoImport({
      imports: ['vue', 'vue-router'],
      resolvers: [],
      dts: 'src/types/auto-imports.d.ts',
      eslintrc: {
        enabled: false,
        filepath: 'eslintrc-auto-import.json',
        globalsPropValue: true,
      },
    }),
    Components({
      dts: 'src/types/auto-components.d.ts',
      resolvers: [spComponentResolver, antdvNextResolver()],
      globs: ['src/components/**/**.{vue, md}'],
    }),
  ],
  resolve: {
    alias: [
      ...appRuntimeAliases,
      { find: '@', replacement: resolve(__dirname, '../src') },
      { find: 'assets', replacement: resolve(__dirname, '../src/assets') },
      { find: 'vue-i18n', replacement: 'vue-i18n/dist/vue-i18n.cjs.js' },
    ],
    extensions: ['.ts', '.js'],
  },
  define: {
    'process.env': {},
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false,
  },
  optimizeDeps: {
    exclude: ['@sparkzxl/ui-components', '@sparkzxl/shared-types', '@sparkzxl/design-tokens'],
  },
  css: {
    preprocessorOptions: {
      less: {
        modifyVars: {
          hack: `true; @import (reference) "${resolve('src/assets/style/breakpoint.less')}";`,
        },
        javascriptEnabled: true,
      },
    },
  },
});
