import { httpClient } from '@sparkzxl/ui-components';

/** 服务端已验证的当前会话租户，仅用于展示，不作为请求上下文凭据。 */
export interface TenantContext {
  tenantId: string;
  tenantName: string;
}

/** 读取当前 token 对应的服务端租户。 */
export function getContextTenant(): Promise<TenantContext> {
  return httpClient.get<TenantContext>({ url: '/oauth/context-tenant' });
}

/** 由服务端校验并持久化当前 token 的选中租户。 */
export function changeContextTenant(tenantId: string): Promise<TenantContext> {
  return httpClient.post<TenantContext>({ url: '/oauth/change-tenant', data: { tenantId } });
}
