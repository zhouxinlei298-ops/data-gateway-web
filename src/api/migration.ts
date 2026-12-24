/**
 * 历史数据管理（任务实例应用名称回填）api 接口
 */
import { httpClient } from '@sparkzxl/ui-components';

const api = {
  appNameBackfillAsync: '/admin/migration/task-instance-app-name/backfill-async',
  appNameBackfillStatus: '/admin/migration/task-instance-app-name/status',
};

export type BackfillState = 'IDLE' | 'RUNNING' | 'SUCCESS' | 'FAILED';

/** 任务实例应用名称回填进度状态 */
export interface AppNameBackfillStatus {
  state: BackfillState;
  scanned: number;
  filled: number;
  /** 任务已被删除、无法关联回填的实例数 */
  skippedNoTask: number;
  startAt: number;
  endAt: number;
  error: string;
}

/** 异步触发任务实例应用名称回填，立即返回；进度通过 appNameBackfillStatus 轮询 */
export function appNameBackfillAsync() {
  return httpClient.post<string>({ url: api.appNameBackfillAsync });
}

/** 任务实例应用名称回填进度状态 */
export function appNameBackfillStatus() {
  return httpClient.get<AppNameBackfillStatus>({ url: api.appNameBackfillStatus });
}