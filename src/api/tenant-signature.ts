import { httpClient } from '@sparkzxl/ui-components';
import type { PageParam, PageRecord } from '@/types/global';

/** 租户签名列表记录；接口不返回明文 Secret。 */
export interface TenantSignatureRow extends Record<string, unknown> {
  id: string | number;
  tenantId: string;
  accessKeyId: string;
  accessKeySecretMasked?: string;
  accessKeyConfigured?: boolean;
  signAlgorithm: 'SPARK1-HMAC-SHA256';
  keyVersion: number;
  status: boolean;
  createdBy?: string;
  createdAt?: string;
  updatedBy?: string;
  updatedAt?: string;
}

/** 保存或更新租户签名入参。 */
export interface TenantSignaturePayload {
  id?: string | number;
  tenantId: string;
  accessKeyId: string;
  accessKeySecret?: string;
  signAlgorithm: 'SPARK1-HMAC-SHA256';
  keyVersion: number;
  status: boolean;
}

/**
 * 分页查询租户签名。
 * @param pagination 分页参数
 * @param query 查询条件
 * @returns 租户签名分页
 */
export function tenantSignaturePage(pagination: PageParam, query: Record<string, unknown>) {
  return httpClient.post<PageRecord<TenantSignatureRow>>({
    url: '/admin/tenant-signature/page',
    params: pagination,
    data: query,
  });
}

/**
 * 查询租户签名详情，响应不包含明文 Secret。
 * @param id 记录标识
 * @returns 租户签名详情
 */
export function tenantSignatureDetail(id: string | number) {
  return httpClient.get<TenantSignatureRow>({ url: '/admin/tenant-signature/getById', params: { id } });
}

/**
 * 删除租户签名。
 * @param id 记录标识
 * @returns 是否删除成功
 */
export function tenantSignatureDelete(id: string | number) {
  return httpClient.delete<boolean>({ url: '/admin/tenant-signature/delete', params: { id } });
}
