<script setup lang="ts">
  import { computed } from 'vue';
  import MappingCard from './MappingCard.vue';
  import SignatureCard from './SignatureCard.vue';
  import UiIcon from './UiIcon.vue';
  import WindowTable from './WindowTable.vue';
  import {
    MAPPING_MODES,
    SIDE_NAV,
    TABLES,
    TENANT_CARDS,
    TOP_GROUPS,
    VIEW_META,
    WORKFLOW_HINT,
    WORKFLOW_STEPS,
    type MappingModeId,
    type WindowView,
  } from './window-data';

  /**
   * 页面上唯一的产品视觉：一个应用窗口，按 view 切换内容。
   * 窗口是一张「图」——里面没有可聚焦的控件，读屏读 aria-label 的文字等价；
   * 需要操作时，控件放在窗口外面（见「四种映射模式」板块）。
   */
  const props = defineProps<{
    view: WindowView;
    /** 只留卡片：开场里的两个「部件」用 */
    bare?: boolean;
    /** 字段映射配置弹窗当前的取值模式 */
    mode?: MappingModeId;
  }>();

  const meta = computed(() => VIEW_META[props.view]);
  const tables = computed(() => TABLES[props.view] ?? []);
  const navItems = computed(() => SIDE_NAV[meta.value.group] ?? []);
  const mappingMode = computed(() => MAPPING_MODES.find((item) => item.id === (props.mode ?? 'source')) ?? MAPPING_MODES[0]);
</script>

<template>
  <figure class="ui ui-panel aw" :class="{ 'aw--bare': bare }" :data-view="view" role="img" :aria-label="meta.alt">
    <div class="aw__all" aria-hidden="true">
      <div class="aw__bar">
        <span class="ui-dots"><i></i><i></i><i></i></span>
        <span class="aw__brand">
          <img class="aw__logo" src="/landing/dgw-logo.svg" alt="" width="16" height="16" />
          <b>数据网关</b>
        </span>
        <span v-if="!bare" class="aw__groups">
          <span v-for="group in TOP_GROUPS" :key="group" :class="{ 'is-on': group === meta.group }">{{ group }}</span>
        </span>
        <span class="ui-spacer"></span>
        <span class="ui-chip ui-chip--plain">示例</span>
      </div>

      <!-- 部件卡：只留卡片，不带窗口外壳 -->
      <div v-if="bare" class="aw__card">
        <SignatureCard v-if="view === 'signatureCard'" />
        <MappingCard v-else :mode="mappingMode" />
      </div>

      <!-- 管理控制台：侧栏 + 主区 -->
      <div v-else class="aw__body">
        <nav class="aw__side">
          <span v-for="item in navItems" :key="item" class="aw__nav" :class="{ 'is-on': item === meta.nav }">{{ item }}</span>
        </nav>
        <div class="aw__main">
          <div class="aw__crumb">
            <span>{{ meta.group }}</span>
            <i>/</i>
            <b>{{ meta.page }}</b>
            <span class="ui-spacer"></span>
            <span v-if="meta.search" class="aw__search"><UiIcon name="search" />{{ meta.search }}</span>
            <span v-if="meta.action" class="ui-btn ui-btn--sm">{{ meta.action }}</span>
          </div>

          <div class="aw__view">
            <div v-if="view === 'mappingEdit'" class="awv awv--dialog">
              <div class="aw__card">
                <MappingCard :mode="mappingMode" />
              </div>
            </div>

            <div v-else-if="view === 'workflow'" class="awv">
              <WindowTable v-for="table in tables" :key="table.columns[0].label" v-bind="table" />
              <ol class="aw-flow aw-flow--3">
                <li v-for="step in WORKFLOW_STEPS" :key="step.name" class="aw-node" :class="{ 'is-gate': step.done }">
                  <b>{{ step.name }}</b>
                  <span>{{ step.note }}</span>
                </li>
              </ol>
              <p class="aw-help"><UiIcon name="info" />{{ WORKFLOW_HINT }}</p>
            </div>

            <div v-else-if="view === 'tenant'" class="awv">
              <div class="aw-tenants">
                <div class="aw-tenant aw-tenant--new">
                  <UiIcon name="users" />
                  <b>新建租户</b>
                </div>
                <div v-for="tenant in TENANT_CARDS" :key="tenant.id" class="aw-tenant">
                  <div class="aw-tenant__head">
                    <b>{{ tenant.name }}</b>
                    <span class="aw-st" :class="tenant.on ? 'aw-st--on' : 'aw-st--off'">{{ tenant.on ? '启用' : '禁用' }}</span>
                  </div>
                  <div class="aw-tenant__row">
                    <span>租户ID</span>
                    <b class="aw-mono">{{ tenant.id }}</b>
                  </div>
                  <div class="aw-tenant__row">
                    <span>用户数量</span>
                    <b>{{ tenant.users }}</b>
                  </div>
                </div>
              </div>
            </div>

            <div v-else class="awv">
              <WindowTable v-for="table in tables" :key="table.title ?? table.columns[0].label" v-bind="table" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </figure>
</template>
