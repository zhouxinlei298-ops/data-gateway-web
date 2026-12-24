import { h, type Component } from 'vue';

/**
 * 详情/只读类弹窗的统一底栏：只保留框架「关闭」按钮（default 样式，非主色）。
 *
 * antdv-next Modal 无 hide-ok / hide-cancel prop（传入不生效），隐藏确定按钮只能走 footer 参数化：
 * footer 为函数时以 { originNode, extra: { OkBtn, CancelBtn } } 调用，返回 h(extra.CancelBtn)
 * 渲染框架自带取消按钮——自动接 cancelText（「关闭」）与 @cancel，宿主无需手动绑事件。
 *
 * 用法：SpAModal 上写 cancel-text="关闭"、:footer="readonlyModalFooter"、@cancel="..."；
 * 编辑类弹窗（提交/运行等主操作）不要使用，保持默认双按钮底栏。
 */
export const readonlyModalFooter = ({ extra }: { extra: { CancelBtn: Component } }) => h(extra.CancelBtn);
