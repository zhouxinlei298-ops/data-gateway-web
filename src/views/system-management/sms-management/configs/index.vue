<template>
  <SmsManagementPage
    resource="sms-config"
    title="短信配置"
    hint="签名和密钥由短信配置管理。腾讯云 SmsSdkAppId 是云厂商短信应用标识，业务应用 appId 仅用于发送时解析租户。编辑时 Secret 留空保留原值。"
    :config="config"
  />
</template>

<script setup lang="ts">
  import SmsManagementPage from '../SmsManagementPage.vue';
  import config from '@/pageconfig/sms-configs.json';
</script>
