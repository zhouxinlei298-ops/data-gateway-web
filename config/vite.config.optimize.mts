/**
 * 优化的 Vite 生产环境配置
 * 功能:
 * 1. 优化的代码分割策略
 * 2. 预加载关键资源
 * 3. 包体积分析与压缩
 * 4. CDN 资源处理 (可选)
 */

import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import vueJsx from '@vitejs/plugin-vue-jsx';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { visualizer } from 'rollup-plugin-visualizer';
import viteCompression from 'vite-plugin-compression';
import type { ComponentResolver } from 'unplugin-vue-components/types';
import { WRAPPED_SP_COMPONENTS } from '../src/components/registry/wrapped-component-names';
import { AntdvNextResolver } from '@antdv-next/auto-import-resolver';
import Components from 'unplugin-vue-components/vite';
import AutoImport from 'unplugin-auto-import/vite';
import svgLoader from 'vite-svg-loader';
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons';

// .mts 以 ESM 加载，没有 __dirname 全局，从模块 URL 推导配置目录。
const __dirname = dirname(fileURLToPath(import.meta.url));


const appRegisteredSpComponents = new Set<string>(WRAPPED_SP_COMPONENTS);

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


// ============================================================================
// 代码分割策略
// ============================================================================

const CODE_SPLITTING_CONFIG = {
  // 输出文件命名
  chunkFileNames: 'static/js/[name]-[hash].js',
  entryFileNames: 'static/js/[name]-[hash].js',
  assetFileNames: 'static/[ext]/[name]-[hash].[ext]',

  // 代码分割规则
  manualChunks: (id: string) => {
    // 1. node_modules 依赖包分割
    if (id.includes('node_modules')) {
      // antdv-next 及其私有子依赖需要先于泛化的 vue/@vue 判断。
      if (id.includes('antdv-next') || id.includes('@antdv-next') || id.includes('@v-c/') || id.includes('@ant-design/')) {
        return 'vendor-antdv';
      }
      // Vue 核心库
      if (id.includes('vue') || id.includes('@vue')) {
        return 'vendor-vue';
      }
      // Vue Router
      if (id.includes('vue-router')) {
        return 'vendor-router';
      }
      // Pinia
      if (id.includes('pinia')) {
        return 'vendor-pinia';
      }
      // ECharts
      if (id.includes('echarts')) {
        return 'vendor-echarts';
      }
      // Axios
      if (id.includes('axios')) {
        return 'vendor-axios';
      }
      // 其他大型依赖
      if (id.includes('lodash')) {
        return 'vendor-lodash';
      }
      if (id.includes('dayjs')) {
        return 'vendor-dayjs';
      }
      if (id.includes('ace-builds')) {
        return 'vendor-ace';
      }

      // 其他第三方库
      return 'vendor';
    }

    // 2. 业务代码分割
    // 注释掉业务代码的独立分割，避免循环依赖
    // components、store、utils 将自然打包到使用它们的页面中
    if (id.includes('src/views')) {
      // 按页面模块分割
      const match = id.match(/src\/views\/([\w-]+)\//);
      if (match) {
        return `page-${match[1]}`;
      }
      return 'pages';
    }
    // 注释掉以下分割规则以避免循环依赖
    // if (id.includes('src/store')) {
    //   return 'store';
    // }
    // if (id.includes('src/utils')) {
    //   return 'utils';
    // }
  },
};

// ============================================================================
// 预加载策略
// ============================================================================

const PREFETCH_CHUNKS = [
  // 预加载关键路由
  'dashboard',
  'login',
];

const PRELOAD_CHUNKS = [
  // 预加载首页需要的资源
  'vendor-vue',
  'vendor-router',
  'vendor-antdv',
];

// ============================================================================
// 压缩配置
// ============================================================================

const COMPRESSION_CONFIG = [
  // Gzip 压缩
  {
    algorithm: 'gzip' as const,
    ext: '.gz',
    threshold: 10240, // 10KB 以上才压缩
    deleteOriginFile: false,
  },
  // Brotli 压缩 (更好但耗时更长)
  {
    algorithm: 'brotliCompress' as const,
    ext: '.br',
    threshold: 10240,
    deleteOriginFile: false,
  },
];

// ============================================================================
// 优化配置
// ============================================================================

export default defineConfig({
  mode: 'production',

  plugins: [
    vue(),
    vueJsx(),
    svgLoader({ svgoConfig: {} }),
    createSvgIconsPlugin({
      iconDirs: [resolve(__dirname, '../src/assets/icons')],
      symbolId: 'icon-[dir]-[name]',
    }),

    // 自动导入 API
    AutoImport({
      imports: ['vue', 'vue-router'],
      resolvers: [],
      dts: 'src/types/auto-imports.d.ts',
    }),

    // 组件自动注册：Sp 包装组件走全局注册，SpA*/Sp* 走组件库，antdv-next 原生组件走 resolver。
    Components({
      dts: 'src/types/auto-components.d.ts',
      resolvers: [spComponentResolver, antdvNextResolver()],
      globs: ['src/components/**/**.{vue,md}'],
    }),

    // Gzip 压缩
    ...COMPRESSION_CONFIG.map((config) => viteCompression(config)),

    // 包体积可视化
    visualizer({
      filename: './dist/stats.html',
      open: false,
      gzipSize: true,
      brotliSize: true,
    }),
  ],

  resolve: {
    alias: [
      {
        find: '@',
        replacement: resolve(__dirname, '../src'),
      },
      {
        find: 'assets',
        replacement: resolve(__dirname, '../src/assets'),
      },
      {
        find: 'vue-i18n',
        replacement: 'vue-i18n/dist/vue-i18n.cjs.js',
      },
      {
        find: 'vue',
        replacement: 'vue/dist/vue.esm-bundler.js',
      },
      {
        find: /^ace-builds$/,
        replacement: 'ace-builds/src-noconflict/ace',
      },
    ],
    extensions: ['.ts', '.js'],
  },

  build: {
    // 目标浏览器
    target: 'es2020',

    // 产物目录
    outDir: 'dist',
    assetsDir: 'static',

    // 源码映射 (生产环境建议关闭或使用 hidden)
    sourcemap: false,

    // 最小化输出
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        pure_funcs: ['console.log', 'console.info'],
      },
    },

    // CSS 代码分割
    cssCodeSplit: true,

    // Chunk 大小警告限制 (20MB)
    chunkSizeWarningLimit: 20480,

    // Rollup 配置
    rollupOptions: {
      output: CODE_SPLITTING_CONFIG,
    },
  },

  define: {
    'process.env': {},
    '__VUE_PROD_HYDRATION_MISMATCH_DETAILS__': false,
  },

  // 优化依赖预构建
  optimizeDeps: {
    include: [
      'vue',
      'vue-router',
      'pinia',
      'antdv-next',
      'axios',
      'lodash',
      'dayjs',
      'echarts',
    ],
    exclude: ['@sparkzxl/ui-components', '@sparkzxl/shared-types', '@sparkzxl/design-tokens'],
  },

  // CSS 配置
  css: {
    preprocessorOptions: {
      less: {
        modifyVars: {
          hack: `true;
               @import (reference) "${resolve('src/assets/style/breakpoint.less')}";
               @import (reference) "${resolve('src/assets/style/breakpoint.less')}";`,
        },
        javascriptEnabled: true,
      },
    },
    // CSS 模块化
    modules: {
      localsConvention: 'camelCase',
    },
  },

  // 开发服务器配置 (生产构建不使用，但保留配置完整性)
  server: {
    hmr: false,
  },

  // 预渲染配置 (可选)
  // prerender: {
  //   routes: ['/'],
  // },
});
