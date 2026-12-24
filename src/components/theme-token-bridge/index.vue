<template>
  <SpThemeTokenBridge :tokens="tokens" />
</template>

<script lang="ts" setup>
  import { SpThemeTokenBridge } from '@sparkzxl/ui-components';

  defineOptions({ name: 'ThemeTokenBridge' });

  defineProps<{ tokens?: Record<string, string> }>();
</script>
