import assert from 'node:assert/strict';
import test from 'node:test';
import { mapTaskInstanceList } from '../src/views/workflow-management/workflow-instance/module/workflowTaskInstanceList.ts';

test('maps every task-bearing node record with its status and completion time', () => {
  assert.deepEqual(
    mapTaskInstanceList('项目标段信息推送（工程）', [
      {
        taskInstanceId: '2076554087891800064',
        status: 'SUCCESS',
        statusName: '成功',
        finishedAt: '2026-07-13 14:27:30',
      },
      {
        taskInstanceId: null,
        status: 'RUNNING',
        statusName: '运行中',
        finishedAt: undefined,
      },
    ]),
    [
      {
        id: '2076554087891800064',
        index: 1,
        nodeName: '项目标段信息推送（工程）',
        status: 'SUCCESS',
        statusName: '成功',
        finishedAt: '2026-07-13 14:27:30',
      },
    ],
  );
});
