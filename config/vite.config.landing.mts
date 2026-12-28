import vue from '@vitejs/plugin-vue';
import fs from 'node:fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

/**
 * 落地页（/landing/）的独立生产构建。
 *
 * 与管理后台同仓、同框架（Vue 3 + TypeScript + Less），但不并入主入口：
 * 主构建把全部 node_modules 归入同一个 vendor 块，落地页不该为它买单；
 * 拆分 vendor 又会改动管理后台现役的产物结构。这里单独产出轻量入口到 dist/landing/。
 *
 * - 必须在主构建之后运行（主构建会清空 dist）：见 package.json 的 build 脚本。
 * - 直接输出到 dist（入口 landing/index.html → dist/landing/index.html，站点访问 /landing/）。
 * - publicDir 保留（让 Vite 认得 /assets/**、/landing/** 这些公共文件、不打包也不告警），
 *   但关闭 copyPublicDir：这些文件由主构建从 public/ 拷贝到站点根，这里不再重复拷贝。
 * - 不引入 AntDV 自动导入、svg-icons、design-tokens 等管理后台专用插件。
 */
const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

export default defineConfig({
  root,
  base: '/',
  mode: 'production',
  plugins: [
    vue(),
    {
      // 输出目录是整个 dist，不能让 Vite 清空它。dist/landing 里还有主构建从 public/landing 拷来的公共文件
      // （boot.js、font.css、menu.*、logo），所以只清掉落地页自己的两项产物。
      name: 'landing:clean-own-output',
      buildStart() {
        fs.rmSync(resolve(root, 'dist/landing/static'), { recursive: true, force: true });
        fs.rmSync(resolve(root, 'dist/landing/index.html'), { force: true });
      },
    },
  ],
  resolve: {
    alias: [{ find: '@', replacement: resolve(root, 'src') }],
    extensions: ['.ts', '.js'],
  },
  css: {
    preprocessorOptions: {
      less: { javascriptEnabled: true },
    },
  },
  build: {
    outDir: resolve(root, 'dist'),
    emptyOutDir: false,
    copyPublicDir: false,
    reportCompressedSize: false,
    rollupOptions: {
      input: resolve(root, 'landing/index.html'),
      output: {
        // 产物全部收在 dist/landing/ 下，不与管理后台的 dist/static 混放
        entryFileNames: 'landing/static/js/[name]-[hash].js',
        chunkFileNames: 'landing/static/js/[name]-[hash].js',
        assetFileNames: 'landing/static/[ext]/[name]-[hash].[ext]',
      },
    },
  },
});
