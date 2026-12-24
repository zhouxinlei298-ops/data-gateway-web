<template>
  <SpAModal :open="open" title="租户范围" :footer="false" width="min(520px, calc(100vw - 32px))" @cancel="handleClose">
    <SpAEmpty v-if="tenants.length === 0" />
    <SpASpace v-else wrap>
      <SpATag v-for="item in tenants" :key="item.tenantId || item.id" color="processing">
        {{ item.tenantName || item.tenantId }}
      </SpATag>
    </SpASpace>
  </SpAModal>
</template>

<script setup lang="ts">
  defineProps<{
    open: boolean;
    tenants: Record<string, any>[];
  }>();

  const emit = defineEmits<{
    (e: 'update:open', value: boolean): void;
  }>();

  const handleClose = () => emit('update:open', false);
</script>
