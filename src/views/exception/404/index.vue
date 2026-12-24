<template>
  <ExceptionResult code="404" :description="translate('exception.result.404.description')" :hint="translate('exception.result.404.hint')">
    <template #actions>
      <SpAButton key="again" size="large" @click="refresh">
        {{ translate('exception.result.404.retry') }}
      </SpAButton>
      <SpAButton key="back" size="large" color="primary" variant="solid" @click="back">
        {{ translate('exception.result.404.back') }}
      </SpAButton>
    </template>
  </ExceptionResult>
</template>

<script setup lang="ts">
  import { useRouter } from 'vue-router';
  import { HOME_ROUTE_NAME } from '@/router/constants';
  import { translate } from '@/locale';
  import ExceptionResult from '../components/ExceptionResult.vue';

  const router = useRouter();

  const back = () => {
    router.push({ name: HOME_ROUTE_NAME });
  };

  const refresh = () => {
    window.location.reload();
  };
</script>
