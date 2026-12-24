<template>
  <SmsManagementPage
    resource="tenant-sms-config"
    title="租户挂载"
    hint="显式选择租户及短信配置；设为默认时，将在事务中取消该租户原默认挂载。挂载所属租户不可修改，需要调整时请删除后重新挂载。"
    :config="config"
  />
</template>

<script setup lang="ts">
  import SmsManagementPage from '../SmsManagementPage.vue';
  import config from '@/pageconfig/sms-tenant-mounts.json';
</script>
