/** 读取生效的 --sp-* 颜色契约；Canvas 场景不能直接使用 CSS var()。 */
export function getSpTokenValue(token: string): string {
  if (typeof window === 'undefined') {
    throw new Error(`SSR 环境无法读取主题 token：${token}`);
  }
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  if (!value) {
    throw new Error(`主题 token 未定义：${token}`);
  }
  return value;
}
