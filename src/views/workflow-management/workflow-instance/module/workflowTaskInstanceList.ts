export interface WorkflowNodeRecord {
  taskInstanceId?: number | string | null;
  status?: string;
  statusName?: string;
  finishedAt?: string;
}

export interface TaskInstanceListItem {
  id: number | string;
  index: number;
  nodeName: string;
  status?: string;
  statusName?: string;
  finishedAt?: string;
}

export function mapTaskInstanceList(nodeName: string, records: WorkflowNodeRecord[]): TaskInstanceListItem[] {
  return records
    .filter(
      (record): record is WorkflowNodeRecord & { taskInstanceId: number | string } =>
        record.taskInstanceId !== null && record.taskInstanceId !== undefined,
    )
    .map((record, index) => ({
      id: record.taskInstanceId,
      index: index + 1,
      nodeName,
      status: record.status,
      statusName: record.statusName,
      finishedAt: record.finishedAt,
    }));
}
