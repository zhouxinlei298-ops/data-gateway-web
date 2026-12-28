import { createApp, h, onMounted } from 'vue';
import LandingPage from './index.vue';
import './landing.css';

/**
 * 界面样式库的模块脚本在页面渲染之后各加载一次，顺序按 starter（见技能 frameworks.md：Vue 在 onMounted 里做这件事）。
 * 模块每个文档只运行一次，所以落地页内的跳转都用页内锚点或整页加载。
 */
const KIT_MODULES = ['/assets/system.js', '/assets/motion/motion.js', '/assets/layout/layout.js', '/assets/diagrams/mount.js'];
/** 开场菜单在窄屏下折叠成按钮，是普通脚本。 */
const PAGE_SCRIPTS = ['/landing/menu.js'];

function loadScript(src: string, isModule: boolean) {
  if (document.querySelector(`script[src="${src}"]`)) return;
  const el = document.createElement('script');
  if (isModule) el.type = 'module';
  el.src = src;
  document.body.append(el);
}

createApp({
  setup() {
    onMounted(() => {
      PAGE_SCRIPTS.forEach((src) => loadScript(src, false));
      KIT_MODULES.forEach((src) => loadScript(src, true));
    });
    return () => h(LandingPage);
  },
}).mount('#landing');
