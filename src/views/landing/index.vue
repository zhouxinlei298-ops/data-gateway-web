<script setup lang="ts">
  import AppWindow from './module/AppWindow.vue';
  import { onBeforeUnmount, onMounted, ref } from 'vue';
  import ConfigLine from './module/ConfigLine.vue';
  import ExchangeMap from './module/ExchangeMap.vue';
  import ExchangeStage from './module/ExchangeStage.vue';
  import FeatureMap from './module/FeatureMap.vue';
  import HeroOpening from './module/HeroOpening.vue';
  import MappingModes from './module/MappingModes.vue';
  import NextSteps from './module/NextSteps.vue';
  import OpenApi from './module/OpenApi.vue';
  import SecurityTenant from './module/SecurityTenant.vue';
  import StatsBand from './module/StatsBand.vue';
  import { CONSOLE_HREF, SERVER_REPOS, WEB_REPOS } from './links';
  import { landingMappingMode, landingWindowView, setLandingWindowView } from './module/window-state';

  const SECTION_VIEWS = {
    features: 'apps',
    map: 'apps',
    exchange: 'apps',
    modes: 'mappingEdit',
    config: 'model',
    security: 'signature',
    openapi: 'apps',
  } as const;
  const isClosing = ref(false);
  let sectionObserver: IntersectionObserver | undefined;

  onMounted(() => {
    sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.target.id === 'next') {
            isClosing.value = entry.isIntersecting;
            return;
          }
          if (!entry.isIntersecting) return;
          const view = SECTION_VIEWS[(entry.target as HTMLElement).id as keyof typeof SECTION_VIEWS];
          if (view) setLandingWindowView(view);
        });
      },
      { rootMargin: '-35% 0px -45% 0px' },
    );
    document
      .querySelectorAll<HTMLElement>('.lp-shell__content > section[id], #next')
      .forEach((section) => sectionObserver?.observe(section));
  });

  onBeforeUnmount(() => sectionObserver?.disconnect());
</script>

<template>
  <main id="top" class="lp-shell">
    <aside class="lp-shell__window" :class="{ 'is-closing': isClosing }" aria-label="数据网关管理控制台示例窗口">
      <AppWindow :view="landingWindowView" :mode="landingMappingMode" />
      <p class="lp-shell__caption">窗口内容会随数据交换步骤与映射模式切换</p>
    </aside>
    <div class="lp-shell__content">
      <HeroOpening />
      <StatsBand />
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
