// vue3-tree-org 的 ESM 入口仅提供 default export（一个含 install/Vue3TreeOrg 属性的对象），
// 但组件库源码按命名导出 `import { Vue3TreeOrg } from 'vue3-tree-org'`。
// 此 shim 把 default 的属性重新导出为命名导出，供联调模式使用。
import pkg from 'vue3-tree-org';

export const Vue3TreeOrg = pkg.Vue3TreeOrg;
export const install = pkg.install;
export default pkg;
