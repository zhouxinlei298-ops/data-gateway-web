<script setup lang="ts">
  import ConfigLine from './module/ConfigLine.vue';
  import ExchangeMap from './module/ExchangeMap.vue';
  import ExchangeStage from './module/ExchangeStage.vue';
  import FeatureMap from './module/FeatureMap.vue';
  import HeroOpening from './module/HeroOpening.vue';
  import MappingModes from './module/MappingModes.vue';
  import NextSteps from './module/NextSteps.vue';
  import OpenApi from './module/OpenApi.vue';
  import SecurityTenant from './module/SecurityTenant.vue';
  import { CONSOLE_HREF, SERVER_REPOS, WEB_REPOS } from './links';
</script>

<template>
  <main id="top" class="lp-shell">
    <div class="lp-shell__content">
      <HeroOpening />
      <FeatureMap />
      <ExchangeMap />
      <ExchangeStage />
      <MappingModes />
      <ConfigLine />
      <SecurityTenant />
      <OpenApi />
    </div>
    <NextSteps />
  </main>
  <footer class="lp-foot ground-inverse bg-deep">
    <div class="lp-foot__row">
      <span class="lp-foot__brand">
        <img src="/landing/dgw-logo.svg" alt="" width="24" height="24" />
        <span>多租户数据交换网关系统 V1.0</span>
      </span>
      <nav class="lp-foot__nav" aria-label="页脚">
        <a :href="CONSOLE_HREF">进入管理控制台</a>
        <a v-for="repo in [...WEB_REPOS, ...SERVER_REPOS]" :key="repo.href" :href="repo.href" target="_blank" rel="noopener noreferrer"
          >{{ repo.name }} · {{ repo.label }}</a
        >
      </nav>
    </div>
    <p class="lp-foot__note">页面中的界面与数据均为示例。</p>
  </footer>
</template>
