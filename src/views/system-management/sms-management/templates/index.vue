<template>
  <SmsManagementPage
    resource="sms-template"
    title="短信模板"
    hint="每个短信配置下，同一业务模板编码只能配置一次。厂商模板 ID 和内容以这里的配置为准。"
    :config="config"
  />
</template>

<script setup lang="ts">
  import SmsManagementPage from '../SmsManagementPage.vue';
  import config from '@/pageconfig/sms-templates.json';
</script>
