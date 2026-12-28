<script setup lang="ts">
  import { SIGNATURE_CARD_FIELDS } from './window-data';
</script>

<template>
  <div class="awv">
    <div class="awc__head">
      <h4>新增签名密钥</h4>
      <p>租户 tenant-demo</p>
    </div>
    <div class="aw-kv">
      <div v-for="field in SIGNATURE_CARD_FIELDS" :key="field.label" class="aw-kv__row">
        <span>{{ field.label }}</span>
        <b :class="{ 'aw-mono': field.mono }">{{ field.value }}</b>
      </div>
    </div>
  </div>
</template>
