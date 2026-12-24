<template>
  <div :class="['sms-phone', { 'sms-phone--compact': compact }]">
    <template v-if="compact">
      <span class="sms-phone__time">10:24</span>
      <div class="sms-phone__bubble">
        <b>{{ senderName }}</b>
        <p class="sms-phone__message">{{ content || '暂无内容' }}</p>
        <small>刚刚</small>
      </div>
    </template>
    <template v-else>
      <div class="sms-phone__bar">
        <span>短信预览</span>
        <span>09:41</span>
      </div>
      <div class="sms-phone__body">
        <div class="sms-phone__message">{{ content || '暂无内容' }}</div>
      </div>
      <div class="sms-phone__footer">{{ footer }}</div>
    </template>
  </div>
</template>

<script setup lang="ts">
  withDefaults(
    defineProps<{
      content: string;
      footer?: string;
      compact?: boolean;
      senderName?: string;
    }>(),
    {
      footer: '仅本地渲染，不会发送短信',
      compact: false,
      senderName: 'Apollo 数据网关',
    },
  );
</script>

<style scoped lang="less">
  .sms-phone {
    overflow: hidden;
    border: 6px solid var(--sp-color-border-strong);
    border-radius: 28px;
    background: var(--sp-color-surface-container);
  }

  .sms-phone__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    border-bottom: 1px solid var(--sp-color-border-weak);
    color: var(--sp-color-text-tertiary);
    font-size: 11px;
  }

  .sms-phone__body {
    min-height: 260px;
    padding: 18px 12px;
    background: var(--sp-color-fill-subtle);
  }

  .sms-phone__message {
    padding: 12px 14px;
    border-radius: 12px 12px 12px 2px;
    background: var(--sp-color-surface-container);
    color: var(--sp-color-text-primary);
    font-size: 13px;
    line-height: 21px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .sms-phone__footer {
    padding: 10px 14px;
    border-top: 1px solid var(--sp-color-border-weak);
    color: var(--sp-color-text-tertiary);
    font-size: 11px;
    text-align: center;
  }

  .sms-phone--compact {
    width: 148px;
    min-height: 276px;
    padding: 8px;
    border-width: 4px;
    border-color: var(--sp-color-text-secondary);
    border-radius: 22px;
  }

  .sms-phone__time {
    display: block;
    padding: 1px 4px 8px;
    color: var(--sp-color-text-tertiary);
    font-size: 7px;
    text-align: center;
  }

  .sms-phone__bubble {
    padding: 9px;
    border-radius: var(--sp-border-radius-block);
    background: var(--sp-color-fill-subtle);
  }

  .sms-phone__bubble b {
    color: var(--sp-color-text-primary);
    font-size: 8px;
  }

  .sms-phone__bubble .sms-phone__message {
    margin: 5px 0;
    padding: 0;
    border-radius: 0;
    color: var(--sp-color-text-secondary);
    background: transparent;
    font-size: 8px;
    line-height: 1.65;
  }

  .sms-phone__bubble small {
    color: var(--sp-color-text-tertiary);
    font-size: 7px;
  }
</style>
