<template>
  <SpAResult status="404">
    <template #subTitle>{{ translate('messageBox.noContent') }}</template>
  </SpAResult>
</template>

<script lang="ts" setup>
  // 消息盒是模板遗留演示件，数据网关未启用消息功能：不请求 /api/message/list，恒显示空态。
  import { translate } from '@/locale';
</script>
