import { reactive, readonly } from 'vue';
import { tokenManager } from '@sparkzxl/ui-components';
import { changeContextTenant, getContextTenant } from '@/api/tenant-context';

const context = reactive({ tenantId: '', tenantName: '', switching: false });
const switchEventKey = 'data-gateway:tenant-context-changed';

/** 当前租户仅保存在内存中展示；每次登录或刷新均重新向服务端获取。 */
export const tenantContext = readonly(context);

/** 清除上次会话的展示状态。 */
export function clearTenantContext(): void {
  context.tenantId = '';
  context.tenantName = '';
  context.switching = false;
}

/** 在路由放行之前加载服务端上下文，不使用本地 master 兜底。 */
export async function loadTenantContext(): Promise<void> {
  const current = await getContextTenant();
  context.tenantId = current.tenantId;
  context.tenantName = current.tenantName;
}

/** 服务端确认切换成功后重载应用，销毁旧租户页面、表单及在途响应处理器。 */
export async function switchTenantContext(tenantId: string): Promise<void> {
  if (context.switching || tenantId === context.tenantId) return;
  context.switching = true;
  try {
    const selected = await changeContextTenant(tenantId);
    context.tenantId = selected.tenantId;
    context.tenantName = selected.tenantName;
    try {
      // 不保存 tenantId 或 token，仅通知同源标签页重新获取各自会话上下文。
      localStorage.setItem(switchEventKey, `${Date.now()}-${Math.random()}`);
    } catch {
      // 浏览器禁用本地存储时不影响已成功的服务端切换和当前页重载。
    }
    window.location.replace('/');
  } finally {
    context.switching = false;
  }
}

/** 同源其他标签页发生切换时重载，避免继续显示旧租户数据。 */
export function installTenantContextSynchronization(): void {
  window.addEventListener('storage', (event) => {
    if (event.key === switchEventKey && event.newValue && tokenManager.getAccessToken()) {
      window.location.replace('/');
    }
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && tokenManager.getAccessToken()) window.location.replace('/');
  });
}
