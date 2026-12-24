import { httpClient } from '@sparkzxl/ui-components';
import { PageParam, PageRecord } from '@/types/global';

function createCrudApi(baseUrl: string) {
  return {
    page(pageParam: PageParam, queryParam: any) {
      return httpClient.post<PageRecord<any>>({
        url: `${baseUrl}/page`,
        params: pageParam,
        data: queryParam,
      });
    },
    list(queryParam: any) {
      return httpClient.post<any[]>({ url: `${baseUrl}/list`, data: queryParam });
    },
    save(param: any) {
      return httpClient.post<any>({ url: `${baseUrl}/save`, data: param });
    },
    update(param: any) {
      return httpClient.post<any>({ url: `${baseUrl}/update`, data: param });
    },
    deleteById(param: any) {
      return httpClient.delete<any>({ url: `${baseUrl}/delete`, params: param });
    },
    getById(param: any) {
      return httpClient.get<any>({ url: `${baseUrl}/getById`, params: param });
    },
  };
}

export const workflowDefinitionApi = createCrudApi('/admin/workflow-definition');
export function validateWorkflowConfig(param: any) {
  return httpClient.get<any>({ url: '/admin/workflow-definition/validateConfig', params: param });
}

export function updateWorkflowDefinitionStatus(param: { id: number | string; status: boolean }) {
  return httpClient.post<any>({ url: '/admin/workflow-definition/updateStatus', params: param });
}

export const workflowTriggerApi = {
  ...createCrudApi('/admin/workflow-trigger'),
  getByWorkflowId(param: any) {
    return httpClient.get<any>({ url: '/admin/workflow-trigger/getByWorkflowId', params: param });
  },
};
export const workflowNodeApi = createCrudApi('/admin/workflow-task-node');
export const workflowEdgeApi = createCrudApi('/admin/workflow-edge');

export function pageWorkflowInstance(pageParam: PageParam, queryParam: any) {
  return httpClient.post<PageRecord<any>>({
    url: '/admin/workflow-instance/page',
    params: pageParam,
    data: queryParam,
  });
}

export function workflowInstanceDetail(param: any) {
  return httpClient.get<any>({ url: '/admin/workflow-instance/detail', params: param });
}

export function clearWorkflowRouteCache() {
  return httpClient.delete<any>({ url: '/admin/workflow-definition/clearRouteCache' });
}

export function warmUpWorkflowRouteCache(param: { id: number | string }) {
  return httpClient.post<any>({ url: '/admin/workflow-definition/warmUpRouteCache', params: param });
}

export function createNewWorkflowVersion(param: { id: number | string }) {
  return httpClient.post<any>({ url: '/admin/workflow-definition/createNewVersion', params: param });
}
