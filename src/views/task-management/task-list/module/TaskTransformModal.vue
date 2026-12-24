<template>
  <SpAModal
    :open="open"
    width="min(880px, calc(100vw - 32px))"
    title-align="start"
    title="转换配置"
    cancel-text="关闭"
    :footer="readonlyModalFooter"
    @cancel="handleClose"
  >
    <div class="task-transform">
      <section class="task-transform__summary">
        <div class="task-transform__title"
          ><b :title="task.taskName || ''">{{ task.taskName || '-' }}</b
          ><span>转换链路</span></div
        >
        <SpATag :color="enabledCount ? 'processing' : 'default'">启用 {{ enabledCount }}/4</SpATag>
      </section>

      <section class="task-transform__pipeline">
        <div class="task-transform__lane">
          <header class="task-transform__lane-head"
            ><span class="task-transform__lane-dir">▼ 请求下行</span><span>{{ requestEnabled }}/2 启用</span></header
          >
          <span class="task-transform__endpoint">请求进入</span>
          <div class="task-transform__steps">
            <div :class="['task-transform__step', task.requestTransform === true ? 'is-on' : 'is-off']">
              <span class="task-transform__badge"><i>1</i></span>
              <div class="task-transform__step-body">
                <div class="task-transform__step-head"
                  ><b>{{ task.requestTransformName || '数据转换' }}</b>
                  <SpStatusTag :bordered="false" :value="task.requestTransform" :map="boolMap('启用', '未启用')"
                /></div>
                <span v-if="task.requestMappingId" class="task-transform__step-id">映射 ID · {{ task.requestMappingId }}</span>
              </div>
            </div>
            <div :class="['task-transform__step', task.requestShouldReEncrypt === true ? 'is-on' : 'is-off']">
              <span class="task-transform__badge"><i>2</i></span>
              <div class="task-transform__step-body">
                <div class="task-transform__step-head"
                  ><b>{{ task.requestShouldReEncryptName || '加密' }}</b>
                  <SpStatusTag :bordered="false" :value="task.requestShouldReEncrypt" :map="boolMap('启用', '未启用')"
                /></div>
              </div>
            </div>
          </div>
          <span class="task-transform__endpoint is-target">发往目标系统</span>
        </div>
        <div class="task-transform__lane">
          <header class="task-transform__lane-head"
            ><span class="task-transform__lane-dir is-return">▲ 响应回流</span><span>{{ responseEnabled }}/2 启用</span></header
          >
          <span class="task-transform__endpoint is-target">目标系统返回</span>
          <div class="task-transform__steps">
            <div :class="['task-transform__step', task.responseShouldReEncrypt === true ? 'is-on' : 'is-off']">
              <span class="task-transform__badge"><i>1</i></span>
              <div class="task-transform__step-body">
                <div class="task-transform__step-head"
                  ><b>{{ task.responseShouldReEncryptName || '解密' }}</b>
                  <SpStatusTag :bordered="false" :value="task.responseShouldReEncrypt" :map="boolMap('启用', '未启用')"
                /></div>
              </div>
            </div>
            <div :class="['task-transform__step', task.responseTransform === true ? 'is-on' : 'is-off']">
              <span class="task-transform__badge"><i>2</i></span>
              <div class="task-transform__step-body">
                <div class="task-transform__step-head"
                  ><b>{{ task.responseTransformName || '数据转换' }}</b>
                  <SpStatusTag :bordered="false" :value="task.responseTransform" :map="boolMap('启用', '未启用')"
                /></div>
                <span v-if="task.responseMappingId" class="task-transform__step-id">映射 ID · {{ task.responseMappingId }}</span>
              </div>
            </div>
          </div>
          <span class="task-transform__endpoint">响应输出</span>
        </div>
      </section>

      <section class="task-transform__details">
        <div class="task-transform__group">
          <header
            ><b>请求侧明细</b><span>{{ requestEnabled }}/2 启用</span></header
          >
          <div class="task-transform__row">
            <dt>请求数据转换</dt>
            <dd><SpStatusTag :bordered="false" :value="task.requestTransform" :map="boolMap(task.requestTransformName, '数据转换')" /></dd>
            <code>{{ task.requestMappingId || '-' }}</code>
          </div>
          <div class="task-transform__row">
            <dt>目标请求加密</dt>
            <dd
              ><SpStatusTag :bordered="false" :value="task.requestShouldReEncrypt" :map="boolMap(task.requestShouldReEncryptName, '加密')"
            /></dd>
            <code>-</code>
          </div>
        </div>
        <div class="task-transform__group">
          <header
            ><b>响应侧明细</b><span>{{ responseEnabled }}/2 启用</span></header
          >
          <div class="task-transform__row">
            <dt>响应数据加密</dt>
            <dd
              ><SpStatusTag
                :bordered="false"
                :value="task.responseShouldReEncrypt"
                :map="boolMap(task.responseShouldReEncryptName, '加密')"
            /></dd>
            <code>-</code>
          </div>
          <div class="task-transform__row">
            <dt>响应数据转换</dt>
            <dd
              ><SpStatusTag :bordered="false" :value="task.responseTransform" :map="boolMap(task.responseTransformName, '数据转换')"
            /></dd>
            <code>{{ task.responseMappingId || '-' }}</code>
          </div>
        </div>
      </section>
    </div>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';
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
  const task = ref<Record<string, any>>({});

  const boolMap = (onText: string, offText: string) => ({
    true: { text: onText, color: 'success' },
    false: { text: offText, color: 'default' },
  });

  const enabledCount = computed(
    () =>
      [
        task.value.requestTransform,
        task.value.requestShouldReEncrypt,
        task.value.responseShouldReEncrypt,
        task.value.responseTransform,
      ].filter((value) => value === true).length,
  );

  const requestEnabled = computed(
    () => [task.value.requestTransform, task.value.requestShouldReEncrypt].filter((value) => value === true).length,
  );

  const responseEnabled = computed(
    () => [task.value.responseShouldReEncrypt, task.value.responseTransform].filter((value) => value === true).length,
  );

  const handleClose = () => {
    emit('event', 'transformClose', false);
  };

  watch(
    () => props.open,
    (open) => {
      if (open) {
        task.value = { ...props.data };
      }
    },
    { immediate: true },
  );
</script>

<style scoped lang="less">
  .task-transform {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }

  .task-transform__summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 14px;
    border: 1px solid var(--sp-color-border-weak);
    border-radius: var(--sp-border-radius-large);
    background: var(--sp-color-surface-container);
  }

  .task-transform__title {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
  }

  .task-transform__title b {
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-size: 14px;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .task-transform__title span {
    flex: 0 0 auto;
    color: var(--sp-color-text-quaternary);
    font-size: 11px;
  }

  .task-transform__pipeline {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  .task-transform__lane {
    display: flex;
    flex-direction: column;
    padding: 14px 16px;
    border: 1px solid var(--sp-color-border-weak);
    border-radius: var(--sp-border-radius-large);
    background: var(--sp-color-surface-container);
  }

  .task-transform__lane-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 12px;

    span:last-child {
      color: var(--sp-color-text-tertiary);
      font-size: 11px;
    }
  }

  .task-transform__lane-dir {
    color: var(--sp-color-text-primary);
    font-size: 12px;
    font-weight: 600;

    &.is-return {
      color: var(--sp-color-text-secondary);
    }
  }

  .task-transform__endpoint {
    padding: 5px 12px;
    color: var(--sp-color-text-tertiary);
    font-size: 11px;
    line-height: 16px;
    text-align: center;
    background: var(--sp-color-fill-subtle);
    border-radius: 999px;

    &.is-target {
      color: var(--sp-color-text-secondary);
    }
  }

  /* 步骤时间线：垂直连线穿过圆形徽标中心 */
  .task-transform__steps {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 10px 0;
    padding-left: 4px;

    &::before {
      position: absolute;
      top: 18px;
      bottom: 18px;
      left: 17px;
      width: 2px;
      content: '';
      background: var(--sp-color-border-default);
    }
  }

  .task-transform__step {
    position: relative;
    display: flex;
    align-items: flex-start;
    gap: 12px;

    &.is-off .task-transform__step-body {
      opacity: 0.62;
    }
  }

  .task-transform__badge {
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    width: 28px;
    height: 28px;
    font-size: 12px;
    border-radius: 50%;

    i {
      font-style: normal;
    }
  }

  .task-transform__step.is-on .task-transform__badge {
    color: #fff;
    font-weight: 600;
    background: var(--sp-primary-6);
  }

  .task-transform__step.is-off .task-transform__badge {
    color: var(--sp-color-text-quaternary);
    background: var(--sp-color-surface-container);
    border: 1px solid var(--sp-color-border-default);
  }

  .task-transform__step-body {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    padding-top: 3px;
  }

  .task-transform__step-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;

    b {
      overflow: hidden;
      color: var(--sp-color-text-primary);
      font-size: 13px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .task-transform__step.is-off .task-transform__step-head b {
    color: var(--sp-color-text-tertiary);
    font-weight: 400;
  }

  .task-transform__step-id {
    color: var(--sp-color-text-tertiary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 11px;
  }

  .task-transform__details {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  .task-transform__group {
    padding: 12px 14px;
    border: 1px solid var(--sp-color-border-weak);
    border-radius: var(--sp-border-radius-large);
    background: var(--sp-color-surface-container);
  }

  .task-transform__group header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 4px;

    b {
      color: var(--sp-color-text-primary);
      font-size: 13px;
      font-weight: 600;
    }

    span {
      color: var(--sp-color-text-tertiary);
      font-size: 11px;
    }
  }

  .task-transform__row {
    display: grid;
    grid-template-columns: 1fr auto minmax(90px, auto);
    gap: 12px;
    align-items: center;
    padding: 8px 0;

    & + .task-transform__row {
      border-top: 1px solid var(--sp-color-border-weak);
    }

    dt {
      overflow: hidden;
      color: var(--sp-color-text-secondary);
      font-size: 12px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    code {
      overflow: hidden;
      color: var(--sp-color-text-tertiary);
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11px;
      text-overflow: ellipsis;
      white-space: nowrap;
      text-align: right;
    }
  }
</style>
