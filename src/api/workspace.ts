/**
 * 仪表盘管理api接口
 */
import { httpClient } from '@sparkzxl/ui-components';

const api = {
  workspaceCount: '/admin/workspace/count',
  transformTaskMonthStats: '/admin/workspace/transform-task/month-stats',
};

export interface WorkspaceDailyStatsDimension {
  code: string;
  name: string;
  totalCount: number;
  successCount: number;
  failedCount: number;
  avgDuration: number;
  maxDuration: number;
  minDuration: number;
  successRate: number;
}

export interface WorkspaceDailyTrend {
  date: string;
  totalCount: number;
  successCount: number;
  failedCount: number;
}

export interface WorkspaceCount {
  apiModelCount: number;
  appCount: number;
  apiCount: number;
  taskCount: number;
}

export interface WorkspaceTransformTaskStats {
  monthTotalCount: number;
  monthSuccessCount: number;
  monthFailedCount: number;
  monthAvgDuration: number;
  monthMaxDuration: number;
  monthMinDuration: number;
  monthSuccessRate: number;
  monthDailyTrend: WorkspaceDailyTrend[];
  monthTaskStats: WorkspaceDailyStatsDimension[];
  monthAppStats: WorkspaceDailyStatsDimension[];
}

export function workspaceCount() {
  return httpClient.get<WorkspaceCount>({ url: api.workspaceCount });
}

export function workspaceTransformTaskMonthStats(month?: string) {
  return httpClient.get<WorkspaceTransformTaskStats>({
    url: api.transformTaskMonthStats,
    params: month ? { month } : undefined,
  });
}
