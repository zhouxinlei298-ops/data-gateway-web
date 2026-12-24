/**
 * Generation packaging analysis
 * 生成打包分析
 */
// .mts 配置以 Node ESM 加载，该包是带 __esModule 的 CJS：默认导入会拿到命名空间对象，
// 必须用具名导入。
import { visualizer } from 'rollup-plugin-visualizer'

export default function configVisualizerPlugin() {
  return visualizer({
    filename: './node_modules/.cache/visualizer/stats.html',
    open: true,
    gzipSize: true,
    brotliSize: true,
  })
}
