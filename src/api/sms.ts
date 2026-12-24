import { httpClient } from '@sparkzxl/ui-components';
import type { PageParam, PageRecord } from '@/types/global';

/** 短信管理资源名称；发送记录仅允许查询和导出。 */
export type SmsResource = 'sms-config' | 'sms-template' | 'tenant-sms-config' | 'sms-record';
/** 管理列表记录，配置密钥只接收脱敏值和已配置标记。 */
export interface SmsRow extends Record<string, unknown> {
  id: string | number;
  provider?: 'ALIYUN' | 'TENCENT';
  accessKeyConfigured?: boolean;
  accessKeySecretMasked?: string;
}
/**
 * 分页查询短信管理记录。
 * @param resource 管理资源名称
 * @param pagination 当前页码及每页数量
 * @param query 查询条件，租户挂载使用显式 tenantId
 * @returns 分页记录及总数
 */
export function smsPage(resource: SmsResource, pagination: PageParam, query: Record<string, unknown>) {
  return httpClient.post<PageRecord<SmsRow>>({ url: `/admin/${resource}/page`, params: pagination, data: query });
}
/**
 * 按标识查询管理记录详情，配置响应不包含明文 Secret。
 * @param resource 管理资源名称
 * @param id 记录标识
 * @returns 管理记录详情
 */
export function smsDetail(resource: SmsResource, id: SmsRow['id']) {
  return httpClient.get<SmsRow>({ url: `/admin/${resource}/getById`, params: { id } });
}
/**
 * 删除配置、模板或租户挂载；引用和默认挂载约束由后端校验。
 * @param resource 可写管理资源名称，不允许传入发送记录
 * @param id 记录标识
 * @returns 删除是否成功
 */
export function smsDelete(resource: Exclude<SmsResource, 'sms-record'>, id: SmsRow['id']) {
  return httpClient.delete<boolean>({ url: `/admin/${resource}/delete`, params: { id } });
}
/**
 * 按当前筛选条件下载发送记录 CSV，文件可能包含手机号和短信内容。
 * @param query 发送记录筛选条件
 * @returns 下载操作结果
 */
export function exportSmsRecords(query: Record<string, unknown>) {
  return httpClient.downloadFile({ url: '/admin/sms-record/export', method: 'post', data: query });
}
