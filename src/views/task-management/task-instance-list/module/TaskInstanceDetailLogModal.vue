<template>
  <SpAModal
    v-model:open="modalVisible"
    width="min(1100px, calc(100vw - 32px))"
    title-align="start"
    title="查看任务实例"
    cancel-text="关闭"
    :footer="readonlyModalFooter"
    @cancel="handleClose"
  >
    <div class="task-instance-detail-log">
      <SpASpin :spinning="detailLoading" style="width: 100%">
        <SpADescriptions title="任务实例" size="middle" :column="2" layout="horizontal" bordered>
          <SpADescriptionsItem label="任务实例ID">{{ formModel.id }}</SpADescriptionsItem>
          <SpADescriptionsItem label="任务名称">{{ formModel.taskName }}</SpADescriptionsItem>
          <SpADescriptionsItem label="RPC类型">
            <SpATag color="magenta">{{ formModel.rpcType }}</SpATag>
          </SpADescriptionsItem>
          <SpADescriptionsItem label="状态">
            <SpStatusTag
              :value="formModel.status"
              :map="{
                '1': { text: formModel.statusName, color: 'default' },
                '2': { text: formModel.statusName, color: 'success' },
                '3': { text: formModel.statusName, color: 'processing' },
                '4': { text: formModel.statusName, color: 'error' },
              }"
            />
          </SpADescriptionsItem>
          <SpADescriptionsItem label="请求URL">{{ formModel.requestUrl }}</SpADescriptionsItem>
          <SpADescriptionsItem label="请求方法">
            <SpStatusTag
              :value="formModel.requestMethod"
              :bordered="false"
              :map="{
                GET: { text: formModel.requestMethod, color: 'success' },
                POST: { text: formModel.requestMethod, color: 'warning' },
                PUT: { text: formModel.requestMethod, color: 'processing' },
                DELETE: { text: formModel.requestMethod, color: 'error' },
              }"
            />
          </SpADescriptionsItem>
        </SpADescriptions>
      </SpASpin>

      <div class="task-instance-detail-log__section-title">实例日志列表</div>
      <SpTable
        v-model:page-param="pageParam"
        :scrollbar="true"
        :scroll="tableScroll"
        :data="tableData"
        pagination
        :total="pageTotal"
        :loading="logLoading"
        :config="tableConfig"
        @event="handleTableEvent"
      />
    </div>
  </SpAModal>
</template>

<script lang="ts" setup>
  import type { TableRecord } from '@sparkzxl/shared-types';
  import { message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import { getById } from '@/api/task-instance';
  import { page } from '@/api/task-instance-log';
  import jsonConfig from '@/pageconfig/task-instance-log.json';
  import { PageParam } from '@/types/global';
  import { readonlyModalFooter } from '@/utils/modal-footer';

  const generateFormModel = () => ({
    id: null,
    taskName: null,
    rpcType: null,
    requestUrl: null,
    requestFormat: null,
    requestMethod: null,
    requestHeaders: '',
    sourceData: '',
    sourceDecryptData: '',
    targetData: '',
    targetDecryptData: '',
    retryCount: 0,
    status: 0,
    statusName: null,
  });

  const props = defineProps({
    open: {
      type: Boolean,
      required: true,
      default: () => false,
    },
    data: {
      type: Object,
      required: false,
    },
  });

  const emit = defineEmits(['event']);
  const modalVisible = ref(props.open);
  const tableScroll = {
    y: 280,
  };
  const { loading: detailLoading, setLoading: setDetailLoading } = useLoading(false);
  const { loading: logLoading, setLoading: setLogLoading } = useLoading(false);
  const formModel = ref<any>(generateFormModel());
  const queryParam = ref({
    instanceId: '',
  });
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const tableConfig = jsonConfig.tableConfig as TableRecord;
  const tableData = ref<any[]>([]);
  const pageTotal = ref<number>(0);

  const fetchTaskInstance = async (data: any) => {
    if (!data?.id) {
      formModel.value = generateFormModel();
      return;
    }
    try {
      setDetailLoading(true);
      const result = await getById({ id: data.id });
      formModel.value = {
        ...generateFormModel(),
        ...result,
      };
    } catch (error) {
      message.error('获取任务实例数据失败');
      console.error('Error fetching task instance data:', error);
      formModel.value = data;
    } finally {
      setDetailLoading(false);
    }
  };

  const fetchLogs = async () => {
    if (!queryParam.value.instanceId) {
      tableData.value = [];
      pageTotal.value = 0;
      return;
    }
    try {
      setLogLoading(true);
      const pageData = await page(pageParam.value, queryParam.value);
      tableData.value = pageData.records || [];
      pageTotal.value = Number.parseInt(pageData.total, 10);
    } finally {
      setLogLoading(false);
    }
  };

  const initData = async (data: any) => {
    if (!data?.id) {
      return;
    }
    queryParam.value.instanceId = data.id;
    pageParam.value = { ...pageParam.value, current: 1 };
    await Promise.all([fetchTaskInstance(data), fetchLogs()]);
  };

  const handleTableEvent = useEventHandle({
    search: fetchLogs,
  });

  const handleClose = () => {
    formModel.value = generateFormModel();
    tableData.value = [];
    pageTotal.value = 0;
    emit('event', 'close', false);
  };

  watch(
    () => [props.open, props.data?.id],
    async ([open]) => {
      modalVisible.value = props.open;
      if (open) {
        await initData(props.data);
      }
    },
    { immediate: true },
  );
</script>

<style scoped lang="less">
  .task-instance-detail-log {
    max-height: 70vh;
    overflow-y: auto;
  }

  .task-instance-detail-log__section-title {
    margin: 16px 0 8px;
    color: var(--sp-color-text-primary);
    font-size: 15px;
    font-weight: 500;
  }
</style>
