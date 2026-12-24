/**
 * 用户管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

const api = {
  page: '/admin/application/page',
  list: '/admin/application/list',
  save: '/admin/application/save',
  update: '/admin/application/update',
  getByAppId: '/admin/application/getByAppId',
  exportJson: '/admin/application/export',
  getCryptoByAppId: '/admin/application-crypto/getByAppId',
  saveCrypto: '/admin/application-crypto/save',
  updateCryptoById: '/admin/application-crypto/update',
  getSignatureByAppId: '/admin/application-signature/getByAppId',
  saveSignature: '/admin/application-signature/save',
  updateSignatureById: '/admin/application-signature/update',
  refreshCache: '/admin/application/refreshCache',
};

export function page(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: api.page,
    params: pageParam,
    data: queryParam,
  });
}

export function applicationList(param: any) {
  return httpClient.post<any>({ url: api.list, data: param });
}

export function save(param: any) {
  return httpClient.post<any>({ url: api.save, data: param });
}

export function update(param: any) {
  return httpClient.post<any>({ url: api.update, data: param });
}

export function getByAppId(param: any) {
  return httpClient.get<any>({ url: api.getByAppId, params: param });
}

export function getCryptoByAppId(param: any) {
  return httpClient.get<any>({ url: api.getCryptoByAppId, params: param });
}

export function saveCrypto(param: any) {
  return httpClient.post<any>({ url: api.saveCrypto, data: param });
}

export function updateCryptoById(param: any) {
  return httpClient.post<any>({ url: api.updateCryptoById, data: param });
}

export function getSignatureByAppId(param: any) {
  return httpClient.get<any>({ url: api.getSignatureByAppId, params: param });
}

export function saveSignature(param: any) {
  return httpClient.post<any>({ url: api.saveSignature, data: param });
}

export function updateSignatureById(param: any) {
  return httpClient.post<any>({ url: api.updateSignatureById, data: param });
}

export function exportJson(queryParam: any) {
  return httpClient.downloadFile({ url: api.exportJson, method: 'post', data: queryParam });
}

export function refreshCache(queryParam: any) {
  return httpClient.post<any>({ url: api.refreshCache, data: queryParam });
}
