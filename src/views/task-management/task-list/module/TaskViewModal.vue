<template>
  <SpAModal
    :open="open"
    width="min(880px, calc(100vw - 32px))"
    title-align="start"
    title="任务详情"
    cancel-text="关闭"
    :footer="readonlyModalFooter"
    @cancel="handleClose"
  >
    <div class="task-view">
      <section class="task-view__summary">
        <div class="task-view__title">
          <span class="task-view__dot" aria-hidden="true"></span>
          <b :title="task.taskName || ''">{{ task.taskName || '-' }}</b>
          <SpATag :color="task.status === true ? 'success' : 'default'">{{ task.status === true ? '启用' : '停用' }}</SpATag>
        </div>
        <span v-if="task.taskId" class="task-view__copy">
          <SpCopyText :text="String(task.taskId)" />
        </span>
      </section>

      <SpATabs v-model:active-key="activeTab" class="task-view__tabs" :items="viewTabs">
        <template #contentRender="{ item }">
          <section v-if="item.key === 'basic'" class="task-view__section">
            <dl class="task-view__grid">
              <div>
                <dt>任务 ID</dt>
                <dd class="is-mono">{{ task.taskId || '-' }}</dd>
              </div>
              <div>
                <dt>最大重试次数</dt>
                <dd>{{ task.maxRetries ?? '-' }}</dd>
              </div>
              <div>
                <dt>创建时间</dt>
                <dd>{{ task.createdAt || '-' }}</dd>
              </div>
              <div>
                <dt>更新时间</dt>
                <dd>{{ task.updatedAt || '-' }}</dd>
              </div>
            </dl>
          </section>

          <section v-else-if="item.key === 'apps'" class="task-view__section">
            <dl class="task-view__grid">
              <div>
                <dt>源应用</dt>
                <dd>{{ joinNameType(task.sourceAppName, task.sourceAppTypeName) }}</dd>
              </div>
              <div>
                <dt>目标应用</dt>
                <dd>{{ joinNameType(task.targetAppName, task.targetAppTypeName) }}</dd>
              </div>
              <div>
                <dt>源 API ID</dt>
                <dd class="is-mono">{{ task.sourceApiId || '-' }}</dd>
              </div>
              <div>
                <dt>目标 API ID</dt>
                <dd class="is-mono">{{ task.targetApiId || '-' }}</dd>
              </div>
            </dl>
          </section>

          <section v-else-if="item.key === 'models'" class="task-view__section">
            <dl class="task-view__grid">
              <div class="task-view__chain">
                <dt>数据模型链路</dt>
                <dd>
                  <span class="task-view__chain-node" :title="task.sourceModelName || ''">
                    <SpATag color="processing">{{ task.sourceModelName || '源数据模型未配置' }}</SpATag>
                  </span>
                  <SpIcon name="ArrowRightOutlined" class="task-view__chain-arrow" />
                  <span class="task-view__chain-node" :title="task.targetModelName || ''">
                    <SpATag color="processing">{{ task.targetModelName || '目标数据模型未配置' }}</SpATag>
                  </span>
                </dd>
              </div>
              <div>
                <dt>请求数据转换</dt>
                <dd><SpStatusTag :bordered="false" :value="task.requestTransform" :map="boolTagMap(task.requestTransformName)" /></dd>
              </div>
              <div>
                <dt>目标请求加密</dt>
                <dd
                  ><SpStatusTag :bordered="false" :value="task.requestShouldReEncrypt" :map="boolTagMap(task.requestShouldReEncryptName)"
                /></dd>
              </div>
              <div>
                <dt>响应数据转换</dt>
                <dd><SpStatusTag :bordered="false" :value="task.responseTransform" :map="boolTagMap(task.responseTransformName)" /></dd>
              </div>
              <div>
                <dt>响应数据加密</dt>
                <dd
                  ><SpStatusTag :bordered="false" :value="task.responseShouldReEncrypt" :map="boolTagMap(task.responseShouldReEncryptName)"
                /></dd>
              </div>
            </dl>
          </section>
        </template>
      </SpATabs>
    </div>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { ref, watch } from 'vue';
  import { readonlyModalFooter } from '@/utils/modal-footer';

  const props = defineProps({
    open: {
      type: Boolean,
      default: () => false,
    },
    data: {
      type: Object,
      default: () => ({}),
    },
  });

  const emit = defineEmits(['event']);
  const activeTab = ref('basic');
  const viewTabs = [
    { key: 'basic', label: '基本信息' },
    { key: 'apps', label: '应用链路' },
    { key: 'models', label: '数据模型与转换' },
  ];

  const task = ref<Record<string, any>>({});

  const joinNameType = (name?: string, extra?: string) => {
    const text = [name, extra]
      .map((item) => String(item || '').trim())
      .filter(Boolean)
      .join(' · ');
    return text || '-';
  };

  const boolTagMap = (name?: string) => ({
    true: { text: name || '启用', color: 'processing' },
    false: { text: name || '-', color: 'default' },
  });

  const handleClose = () => {
    emit('event', 'viewClose', false);
  };

  watch(
    () => props.open,
    (open) => {
      if (open) {
        task.value = { ...props.data };
        activeTab.value = 'basic';
      }
    },
    { immediate: true },
  );
</script>

<style scoped lang="less">
  .task-view {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .task-view__summary {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 14px;
    border: 1px solid var(--sp-color-border-weak);
    border-radius: var(--sp-border-radius-large);
    background: var(--sp-color-surface-container);
  }

  .task-view__title {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .task-view__title b {
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-size: 14px;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .task-view__dot {
    flex: 0 0 auto;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--sp-color-strong-success);
  }

  .task-view__tabs {
    min-width: 0;
  }

  .task-view__section {
    padding: 4px 0 8px;
  }

  .task-view__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px 24px;
    margin: 0;
  }

  .task-view__grid div {
    min-width: 0;
  }

  .task-view__grid dt {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .task-view__grid dd {
    margin: 2px 0 0;
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-size: 13px;
    line-height: 20px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .task-view__grid dd.is-mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
  }

  .task-view__chain {
    grid-column: 1 / -1;
  }

  .task-view__chain dd {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    white-space: normal;
  }

  .task-view__chain-node {
    display: inline-flex;
    max-width: 260px;
    overflow: hidden;
  }

  .task-view__chain-node .ant-tag {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .task-view__chain-arrow {
    flex: 0 0 auto;
    color: var(--sp-color-text-quaternary);
  }

  @media (max-width: 640px) {
    .task-view__grid {
      grid-template-columns: minmax(0, 1fr);
    }

    /* 窄屏摘要条让位任务名；taskId 在「基本信息」页签已有完整展示 */
    .task-view__copy {
      display: none;
    }
  }
</style>
