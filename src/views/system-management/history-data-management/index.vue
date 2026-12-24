<template>
  <div class="history-data-management">
    <SpAlert type="info" class="intro-alert" message="应用名称回填">
      <template #description>
        任务实例「应用链路」列依赖源/目标应用名称：sourceAppName 为新增字段、targetAppName 此前不落库，存量实例两者无值。 回填按 taskId
        关联任务定义（sys_transform_task）补齐缺失字段，仅处理缺失字段，任务已删除的实例会跳过； 幂等可重复执行，建议低峰期执行。
      </template>
    </SpAlert>

    <SpACard title="回填操作" class="section-card">
      <template #extra>
        <SpATag :color="appNameStateColor">{{ appNameStateText }}</SpATag>
      </template>
      <SpASpace align="center">
        <SpAPopconfirm
          title="确认执行应用名称回填？将按 taskId 关联任务定义分批回填缺失字段，大数据量下可能持续数分钟，建议低峰期执行。"
          ok-text="执行回填"
          cancel-text="取消"
          @confirm="startAppNameBackfill"
        >
          <SpAButton color="primary" variant="solid" :loading="appNameStartLoading" :disabled="appNameRunning">执行回填</SpAButton>
        </SpAPopconfirm>
        <span v-if="appNameRunning" class="running-text"> 回填执行中：已扫描 {{ appNameStatus.scanned }} 条 </span>
      </SpASpace>
    </SpACard>

    <SpACard v-if="appNameStatusVisible" title="回填进度" class="section-card">
      <SpAlert v-if="appNameStatus.state === 'FAILED'" type="error" class="error-alert" :message="appNameStatus.error || '回填任务失败'" />
      <SpADescriptions :column="4" size="small" bordered class="status-desc">
        <SpADescriptionsItem label="已扫描">{{ appNameStatus.scanned }}</SpADescriptionsItem>
        <SpADescriptionsItem label="已回填">{{ appNameStatus.filled }}</SpADescriptionsItem>
        <SpADescriptionsItem label="任务缺失跳过">{{ appNameStatus.skippedNoTask }}</SpADescriptionsItem>
        <SpADescriptionsItem label="耗时">{{ appNameCostText }}</SpADescriptionsItem>
      </SpADescriptions>
    </SpACard>
  </div>
</template>

<script setup lang="ts">
  import { computed, onUnmounted, ref } from 'vue';
  import { message } from 'antdv-next';
  import {
    appNameBackfillAsync,
    appNameBackfillStatus,
    type AppNameBackfillStatus as AppNameBackfillStatusData,
    type BackfillState,
  } from '@/api/migration';

  const POLL_INTERVAL_MS = 2000;

  const appNameStartLoading = ref(false);
  const appNameStatus = ref<AppNameBackfillStatusData>({
    state: 'IDLE',
    scanned: 0,
    filled: 0,
    skippedNoTask: 0,
    startAt: 0,
    endAt: 0,
    error: '',
  });

  let appNamePollTimer: ReturnType<typeof setInterval> | undefined;

  const appNameRunning = computed(() => appNameStatus.value.state === 'RUNNING');
  const appNameStatusVisible = computed(() => appNameStatus.value.state !== 'IDLE');

  const appNameStateColor = computed(() => {
    const map: Record<BackfillState, string> = {
      IDLE: 'default',
      RUNNING: 'processing',
      SUCCESS: 'success',
      FAILED: 'error',
    };
    return map[appNameStatus.value.state];
  });

  const appNameStateText = computed(() => {
    const map: Record<BackfillState, string> = {
      IDLE: '未执行',
      RUNNING: '执行中',
      SUCCESS: '已完成',
      FAILED: '失败',
    };
    return map[appNameStatus.value.state];
  });

  const appNameCostText = computed(() => {
    if (!appNameStatus.value.startAt) {
      return '-';
    }
    const end = appNameStatus.value.endAt > 0 ? appNameStatus.value.endAt : Date.now();
    return `${((end - appNameStatus.value.startAt) / 1000).toFixed(1)}s`;
  });

  const stopAppNamePolling = () => {
    if (appNamePollTimer) {
      clearInterval(appNamePollTimer);
      appNamePollTimer = undefined;
    }
  };

  const pollAppNameStatus = async () => {
    appNameStatus.value = await appNameBackfillStatus();
    if (appNameStatus.value.state !== 'RUNNING') {
      stopAppNamePolling();
      if (appNameStatus.value.state === 'SUCCESS') {
        message.success('应用名称回填完成');
      } else if (appNameStatus.value.state === 'FAILED') {
        message.error('应用名称回填任务失败，请查看失败详情');
      }
    }
  };

  const startAppNamePolling = () => {
    stopAppNamePolling();
    pollAppNameStatus();
    appNamePollTimer = setInterval(pollAppNameStatus, POLL_INTERVAL_MS);
  };

  const startAppNameBackfill = async () => {
    appNameStartLoading.value = true;
    try {
      const tip = await appNameBackfillAsync();
      message.info(tip || '应用名称回填任务已启动');
      startAppNamePolling();
    } finally {
      appNameStartLoading.value = false;
    }
  };

  const loadAppNameStatusOnce = async () => {
    appNameStatus.value = await appNameBackfillStatus();
    if (appNameStatus.value.state === 'RUNNING') {
      startAppNamePolling();
    }
  };

  loadAppNameStatusOnce();

  onUnmounted(() => {
    stopAppNamePolling();
  });
</script>

<style scoped lang="less">
  .history-data-management {
    .intro-alert {
      margin-bottom: 16px;
    }

    .section-card {
      margin-bottom: 16px;
    }

    .error-alert {
      margin-bottom: 16px;
    }

    .status-desc {
      margin-bottom: 16px;
    }

    .running-text {
      color: rgb(22 119 255);
    }
  }
</style>
