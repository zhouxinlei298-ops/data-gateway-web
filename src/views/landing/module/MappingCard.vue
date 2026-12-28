<script setup lang="ts">
  import { MAPPING_MODES, type MappingMode } from './window-data';

  defineProps<{ mode: MappingMode }>();
</script>

<template>
  <div class="awv">
    <div class="awc__head">
      <h4>请求字段映射配置</h4>
      <p>目标字段 biz_no（业务编号）</p>
    </div>
    <div class="awc__field">
      <span class="awc__label">取值模式</span>
      <div class="awc__radios">
        <span v-for="item in MAPPING_MODES" :key="item.id" class="awc__radio" :class="{ 'is-on': item.id === mode.id }">
          <i></i>{{ item.label }}
        </span>
      </div>
    </div>
    <div class="aw-kv awc__source">
      <div class="aw-kv__row">
        <span>源字段</span>
        <b>{{ mode.source }}</b>
      </div>
    </div>
    <div class="aw-rules">
      <div v-for="block in mode.blocks" :key="block.title" class="aw-rule">
        <span>{{ block.title }}</span>
        <b :class="{ 'aw-mono': block.mono }">{{ block.value }}</b>
      </div>
    </div>
    <div class="aw-chain">
      <span class="aw-chain__label">映射规则生效顺序</span>
      <ol>
        <li v-for="step in mode.chain" :key="step">{{ step }}</li>
      </ol>
    </div>
    <div class="awc__actions">
      <span class="ui-btn ui-btn--ghost">关闭</span>
      <span class="ui-btn">确定</span>
    </div>
  </div>
</template>
