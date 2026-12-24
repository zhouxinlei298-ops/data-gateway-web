<template>
  <SpASpin :spinning="loading" :styles="{ root: { width: '100%', height: '100%' }, container: { height: '100%' } }">
    <SpACard
      :styles="{
        root: { display: 'flex', flexDirection: 'column', height: '100%' },
        header: { paddingBottom: '0', border: 0 },
        body: {
          flex: '1 1 auto',
          display: 'flex',
          flexDirection: 'column',
          padding: '10px 20px 20px 20px',
        },
      }"
      :title="translate('welcome.latestInstances')"
    >
      <template #extra>
        <SpATypographyLink @click="jumpInstanceList()">{{ translate('workplace.viewMore') }}</SpATypographyLink>
      </template>

      <div v-if="!loading && instanceList.length" class="instance-list">
        <div v-for="item in instanceList" :key="item.id" class="instance-row" @click="jumpInstanceList()">
          <span class="status-dot" :class="`is-${statusMeta(item.status).dot}`"></span>
          <span class="instance-name" :title="item.taskName">{{ item.taskName || '-' }}</span>
          <SpATag class="instance-status" :color="statusMeta(item.status).tag">
            {{ item.statusName || '-' }}
          </SpATag>
          <span class="instance-time">{{ formatTime(item.createdAt) }}</span>
        </div>
      </div>

      <div v-else-if="!loading" class="empty-state">
        <div class="empty-icon">
          <SpIcon icon="icon-task" :size="34" />
        </div>
        <div class="empty-title">{{ translate('welcome.emptyInstanceTitle') }}</div>
        <div class="empty-desc">{{ translate('welcome.emptyInstanceDesc') }}</div>
        <SpAButton color="primary" variant="solid" class="empty-action" @click="jumpInstanceList()">
          <template #icon>
            <SpIcon icon="icon-task-instance" :size="16" />
          </template>
          {{ translate('welcome.goInstanceList') }}
        </SpAButton>
      </div>
    </SpACard>
  </SpASpin>
</template>

<script setup lang="ts">
  import { useLoading } from '@sparkzxl/ui-components';
  import { useRouter } from 'vue-router';
  import { page as pageTaskInstance } from '@/api/task-instance';
  import { translate } from '@/locale';

  /** 实例状态 → 展示元数据（状态点与 Tag 色）。1 待处理 / 2 处理中 / 3 成功 / 4 失败。 */
  const STATUS_META: Record<number, { tag: string; dot: string }> = {
    1: { tag: 'warning', dot: 'warning' },
    2: { tag: 'processing', dot: 'processing' },
    3: { tag: 'success', dot: 'success' },
    4: { tag: 'error', dot: 'error' },
  };
  const DEFAULT_META = { tag: 'default', dot: 'default' };

  const statusMeta = (status?: number) => STATUS_META[status ?? 0] ?? DEFAULT_META;

  const formatTime = (value?: string) => (value ? String(value).replace('T', ' ').slice(0, 16) : '-');

  const { loading, setLoading } = useLoading(true);
  const instanceList = ref<any[]>([]);
  const router = useRouter();

  const loadLatestInstances = async () => {
    try {
      const pageData = await pageTaskInstance({ current: 1, size: 5 }, {});
      instanceList.value = pageData?.records || [];
    } finally {
      setLoading(false);
    }
  };
  loadLatestInstances();

  const jumpInstanceList = async () => {
    await router.push({ name: 'TaskInstanceList' });
  };
</script>

<style scoped lang="less">
  .instance-list {
    display: flex;
    flex-direction: column;
  }

  .instance-row {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 42px;
    padding: 4px 10px;
    cursor: pointer;
    border-radius: 6px;
    transition: background-color 0.2s;

    &:hover {
      background-color: var(--sp-color-fill-selected);
    }

    & + .instance-row {
      border-top: 1px solid var(--sp-color-border-weak);
    }
  }

  .status-dot {
    flex: none;
    width: 7px;
    height: 7px;
    border-radius: 50%;

    &.is-success {
      background: var(--sp-success-6);
      box-shadow: 0 0 0 3px var(--sp-success-1);
    }

    &.is-error {
      background: var(--sp-danger-6);
      box-shadow: 0 0 0 3px rgba(255, 77, 79, 0.12);
    }

    &.is-processing {
      background: rgb(var(--sp-primary-6));
      box-shadow: 0 0 0 3px rgb(var(--sp-primary-1));
    }

    &.is-warning {
      background: var(--sp-warning-6);
      box-shadow: 0 0 0 3px rgba(250, 173, 20, 0.14);
    }

    &.is-default {
      background: var(--sp-color-text-quaternary);
    }
  }

  .instance-name {
    flex: 1 1 auto;
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-size: 14px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .instance-status {
    flex: none;
  }

  .instance-time {
    flex: none;
    width: 118px;
    color: var(--sp-color-text-tertiary);
    font-size: 13px;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  .empty-state {
    display: flex;
    min-height: 238px;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
  }

  .empty-icon {
    display: flex;
    width: 58px;
    height: 58px;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    color: rgb(var(--sp-primary-6));
    background: rgb(var(--sp-primary-1));
  }

  .empty-title {
    margin-top: 14px;
    color: var(--sp-color-text-primary);
    font-size: 16px;
    font-weight: 600;
    line-height: 24px;
  }

  .empty-desc {
    max-width: 360px;
    margin-top: 8px;
    color: var(--sp-color-text-tertiary);
    font-size: 14px;
    line-height: 22px;
  }

  .empty-action {
    margin-top: 16px;
    border-radius: 4px;
  }
</style>
