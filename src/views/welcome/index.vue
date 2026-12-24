<template>
  <div class="container">
    <SpASpin v-if="loadingActive === true" class="page-loading-overlay" size="large" description="加载中..." />
    <div class="welcome-overview">
      <div class="welcome-hero">
        <span class="hero-orbit" aria-hidden="true"></span>
        <div class="hero-copy">
          <div class="welcome-text">{{ welcomeGreeting }}</div>
          <div class="hero-title">{{ translate('welcome.heroTitle') }}</div>
          <div class="hero-desc">{{ translate('welcome.heroDesc') }}</div>
        </div>
        <div class="hero-actions">
          <SpAButton color="primary" variant="solid" class="hero-primary-btn" @click="jumpRoute('ApplicationManagement')">
            <template #icon>
              <SpIcon icon="icon-application-management" :size="16" />
            </template>
            {{ translate('welcome.appAccess') }}
          </SpAButton>
          <SpAButton class="hero-secondary-btn" @click="jumpRoute('Dashboard')">
            <template #icon>
              <SpIcon icon="icon-home" :size="16" />
            </template>
            {{ translate('welcome.viewDashboard') }}
          </SpAButton>
        </div>
      </div>
      <div class="overview-grid">
        <button v-for="item in countCards" :key="item.label" class="overview-item" type="button" @click="jumpRoute(item.routeName)">
          <span class="overview-icon"><SpIcon :icon="item.icon" :size="24" /></span>
          <span class="overview-copy">
            <span class="overview-label">{{ item.label }}</span>
            <strong
              >{{ item.value.toLocaleString() }}<small>{{ item.unit }}</small></strong
            >
          </span>
        </button>
      </div>
    </div>

    <SpARow :gutter="16" style="margin-top: 16px">
      <SpACol :xs="24" :sm="24" :md="8" class="bottom-col">
        <div class="panel app-panel task-panel">
          <TaskInstanceData />
        </div>
      </SpACol>
      <SpACol :xs="24" :sm="24" :md="8" class="bottom-col">
        <div class="panel stats-panel">
          <TaskStats />
        </div>
      </SpACol>
      <SpACol :xs="24" :sm="24" :md="8" class="bottom-col">
        <div class="panel moduler-wrap quick-panel">
          <QuickOperation />
        </div>
      </SpACol>
    </SpARow>

    <SpARow :gutter="16" style="margin-top: 16px">
      <SpACol :span="24">
        <div class="panel-intro-panel">
          <SpACard :styles="{ header: { paddingBottom: '0', border: 0 }, body: { padding: '10px 20px 20px 20px' } }">
            <template #title>
              {{ translate('welcome.intro') }}
            </template>
            <SpATypographyParagraph class="intro-text">
              {{ translate('welcome.introDesc') }}
            </SpATypographyParagraph>
            <SpARow :gutter="16" style="margin-top: 8px">
              <SpACol v-for="feature in features" :key="feature.title" :xs="24" :sm="8" :md="4">
                <div class="feature-card">
                  <div class="feature-icon">
                    <SpIcon :icon="feature.icon" :size="24" />
                  </div>
                  <div class="feature-title">{{ translate(feature.title) }}</div>
                  <div class="feature-desc">{{ translate(feature.desc) }}</div>
                </div>
              </SpACol>
            </SpARow>
          </SpACard>
        </div>
      </SpACol>
    </SpARow>
  </div>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue';
  import { useRequestLoading } from '@sparkzxl/ui-components';
  import { useRouter } from 'vue-router';
  import { workspaceCount } from '@/api/workspace';
  import { translate } from '@/locale';
  import { useUserStore } from '@/store';
  import { timeFix, welcome } from '@/utils/util';
  import TaskInstanceData from '@/views/welcome/components/taskInstanceData.vue';
  import QuickOperation from '@/views/welcome/components/quick-operation.vue';
  import TaskStats from '@/views/welcome/components/taskStats.vue';

  const countData = ref();
  const router = useRouter();
  const userStore = useUserStore();
  const welcomeText = welcome();
  const welcomeGreeting = computed(() => `${timeFix()}！${userStore.name}，${welcomeText}`);
  const { active, track } = useRequestLoading({ minDuration: 200 });
  const loadingActive = computed(() => active.value);
  const fetchCount = async () => {
    countData.value = await track(workspaceCount());
  };
  fetchCount();

  const jumpRoute = (name: string) => {
    router.push({ name });
  };

  const countCards = computed(() => [
    {
      label: translate('welcome.count.model'),
      value: Number(countData.value?.apiModelCount || 0),
      unit: translate('workplace.pecs'),
      icon: 'icon-model-manager',
      routeName: 'ModelManagement',
    },
    {
      label: translate('welcome.count.app'),
      value: Number(countData.value?.appCount || 0),
      unit: translate('workplace.pecs'),
      icon: 'icon-application-management',
      routeName: 'ApplicationManagement',
    },
    {
      label: translate('welcome.count.api'),
      value: Number(countData.value?.apiCount || 0),
      unit: translate('workplace.pecs'),
      icon: 'icon-api-management',
      routeName: 'ApiManagement',
    },
    {
      label: translate('welcome.count.task'),
      value: Number(countData.value?.taskCount || 0),
      unit: translate('workplace.pecs'),
      icon: 'icon-task',
      routeName: 'TaskList',
    },
  ]);

  const features = [
    { icon: 'icon-model-manager', title: 'welcome.feature.model', desc: 'welcome.feature.modelDesc' },
    { icon: 'icon-application-management', title: 'welcome.feature.app', desc: 'welcome.feature.appDesc' },
    { icon: 'icon-api-management', title: 'welcome.feature.api', desc: 'welcome.feature.apiDesc' },
    { icon: 'icon-rule-management', title: 'welcome.feature.rule', desc: 'welcome.feature.ruleDesc' },
    { icon: 'icon-task', title: 'welcome.feature.task', desc: 'welcome.feature.taskDesc' },
    { icon: 'icon-mock-data', title: 'welcome.feature.mock', desc: 'welcome.feature.mockDesc' },
  ];
</script>

<style lang="less" scoped>
  .page-loading-overlay {
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: rgba(255, 255, 255, 0.45);
  }

  .container {
    background-color: var(--sp-color-surface-subtle);
    height: calc(100vh - 20vh);
    overflow-y: auto;
  }

  .panel {
    background-color: var(--sp-color-surface-container);
    border-radius: 4px;
    height: 360px;
  }

  .welcome-overview {
    overflow: hidden;
    border-radius: 8px;
    background: var(--sp-color-surface-container);
    box-shadow: 0 2px 10px rgba(29, 33, 41, 0.06);
  }

  .welcome-hero {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    overflow: hidden;
    min-height: 166px;
    padding: 36px 40px;
    color: #fff;
    background-color: #041027;
    background-image:
      linear-gradient(180deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0) 44%),
      radial-gradient(70% 116% at 90% 0%, rgba(56, 189, 248, 0.4) 0%, rgba(56, 189, 248, 0) 62%),
      radial-gradient(48% 76% at 86% 112%, rgba(59, 130, 246, 0.28) 0%, rgba(59, 130, 246, 0) 66%),
      radial-gradient(64% 106% at 2% 104%, rgba(45, 212, 191, 0.24) 0%, rgba(45, 212, 191, 0) 58%),
      radial-gradient(130% 150% at 50% 140%, rgba(2, 10, 30, 0.42) 0%, rgba(2, 10, 30, 0) 62%),
      linear-gradient(112deg, #041027 0%, #062a55 38%, #0a4a8c 70%, #04182f 100%);
    isolation: isolate;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16);
  }

  .welcome-hero::before {
    position: absolute;
    z-index: 1;
    inset: 0;
    background-image:
      linear-gradient(rgba(255, 255, 255, 0.07) 1px, rgba(255, 255, 255, 0) 1px),
      linear-gradient(90deg, rgba(255, 255, 255, 0.07) 1px, rgba(255, 255, 255, 0) 1px),
      url('data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="180" height="180"%3E%3Cfilter id="n"%3E%3CfeTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch"/%3E%3C/filter%3E%3Crect width="180" height="180" filter="url(%23n)" opacity="0.4"/%3E%3C/svg%3E');
    background-size:
      44px 44px,
      44px 44px,
      180px 180px;
    content: '';
    opacity: 0.85;
    pointer-events: none;
    -webkit-mask-image: radial-gradient(140% 132% at 20% 24%, #000 10%, rgba(0, 0, 0, 0.4) 60%, rgba(0, 0, 0, 0) 92%);
    mask-image: radial-gradient(140% 132% at 20% 24%, #000 10%, rgba(0, 0, 0, 0.4) 60%, rgba(0, 0, 0, 0) 92%);
  }

  .welcome-hero::after {
    position: absolute;
    z-index: 0;
    top: -40%;
    right: -12%;
    width: 62%;
    height: 190%;
    border-radius: 50%;
    background: radial-gradient(closest-side, rgba(96, 165, 250, 0.44) 0%, rgba(96, 165, 250, 0) 70%);
    content: '';
    filter: blur(38px);
    mix-blend-mode: screen;
    opacity: 0.66;
    pointer-events: none;
  }

  .hero-orbit {
    position: absolute;
    z-index: 1;
    top: 50%;
    right: -120px;
    width: 420px;
    height: 420px;
    border-radius: 50%;
    background:
      radial-gradient(closest-side, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0) 72%),
      repeating-radial-gradient(closest-side, rgba(255, 255, 255, 0.16) 0 1px, rgba(255, 255, 255, 0) 1px 42px);
    pointer-events: none;
    transform: translateY(-50%);
    -webkit-mask-image: radial-gradient(closest-side, #000 30%, rgba(0, 0, 0, 0.5) 62%, rgba(0, 0, 0, 0) 82%);
    mask-image: radial-gradient(closest-side, #000 30%, rgba(0, 0, 0, 0.5) 62%, rgba(0, 0, 0, 0) 82%);
  }

  .hero-copy {
    position: relative;
    z-index: 2;
    min-width: 0;
  }

  .hero-title {
    margin-top: 14px;
    color: #fff;
    font-size: 30px;
    font-weight: 700;
    line-height: 1.3;
  }

  .welcome-text {
    display: inline-flex;
    align-items: center;
    padding: 4px 14px;
    border: 1px solid rgba(125, 211, 252, 0.42);
    border-radius: 20px;
    background: rgba(56, 189, 248, 0.16);
    color: #7dd3fc;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.5;
  }

  .hero-desc {
    max-width: 760px;
    margin-top: 16px;
    color: rgba(191, 219, 254, 0.85);
    font-size: 15px;
    line-height: 1.8;
  }

  .hero-actions {
    position: relative;
    z-index: 2;
    display: flex;
    flex-shrink: 0;
    gap: 12px;
    margin-left: 32px;
  }

  .hero-primary-btn,
  .hero-secondary-btn {
    height: 36px;
    border-radius: 4px;
  }

  .hero-primary-btn {
    border-color: rgb(var(--sp-primary-rgb-6));
    background: rgb(var(--sp-primary-rgb-6));
  }

  .hero-secondary-btn {
    color: rgb(var(--sp-primary-rgb-6));
    border: none;
    background: #fff;
  }

  .hero-actions .hero-secondary-btn:hover {
    color: rgb(var(--sp-primary-rgb-6));
    background: #fff;
    box-shadow: 0 6px 18px rgba(2, 10, 30, 0.32);
    transform: translateY(-1px);
  }

  .hero-actions .hero-secondary-btn:focus-visible {
    color: rgb(var(--sp-primary-rgb-6));
    background: #fff;
    box-shadow: 0 0 0 3px rgba(125, 211, 252, 0.55);
  }

  .hero-actions .hero-secondary-btn:active {
    color: rgb(var(--sp-primary-rgb-6));
    background: rgba(255, 255, 255, 0.88);
    box-shadow: 0 2px 8px rgba(2, 10, 30, 0.28);
    transform: translateY(0);
  }

  .hero-actions .hero-primary-btn:hover {
    box-shadow: 0 6px 18px rgba(2, 10, 30, 0.32);
    transform: translateY(-1px);
  }

  .hero-actions .hero-primary-btn:active {
    transform: translateY(0);
  }

  .overview-grid {
    display: grid;
    gap: 16px;
    padding: 16px;
    border: 1px solid var(--sp-color-border-default);
    border-top: 0;
    border-radius: 0 0 10px 10px;
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .overview-item {
    display: flex;
    align-items: center;
    width: 100%;
    min-width: 0;
    min-height: 96px;
    padding: 18px;
    text-align: left;
    background: var(--sp-color-surface-container);
    border: 0;
    border-right: 1px solid var(--sp-color-border-default);
    cursor: pointer;
    transition: background-color 0.2s ease;
  }

  .overview-item:hover {
    background: var(--sp-color-fill-subtle);
  }

  .overview-item:last-child {
    border-right: 0;
  }

  .overview-icon {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    margin-right: 12px;
    color: rgb(var(--sp-primary-rgb-6));
    background: rgb(var(--sp-primary-rgb-1));
    border-radius: 50%;
  }

  .overview-copy {
    display: grid;
    min-width: 0;
    gap: 6px;
  }

  .overview-label {
    color: var(--sp-color-text-secondary);
    font-size: 13px;
  }

  .overview-copy strong {
    color: var(--sp-color-text-primary);
    font-size: 24px;
    font-weight: 700;
    line-height: 1;
  }

  .overview-copy small {
    margin-left: 4px;
    color: var(--sp-color-text-tertiary);
    font-size: 13px;
    font-weight: 500;
  }

  .app-panel {
    overflow: hidden;
  }

  @media (prefers-reduced-motion: no-preference) {
    .welcome-hero::after {
      animation: hero-aurora 26s ease-in-out infinite;
    }
  }

  @keyframes hero-aurora {
    0% {
      opacity: 0.55;
      transform: translate3d(-3%, -2%, 0) scale(1.02);
    }

    50% {
      opacity: 0.8;
      transform: translate3d(4%, 3%, 0) scale(1.12);
    }

    100% {
      opacity: 0.55;
      transform: translate3d(-3%, -2%, 0) scale(1.02);
    }
  }

  @media (max-width: 992px) {
    .welcome-hero {
      align-items: flex-start;
      flex-direction: column;
    }

    .hero-actions {
      margin-top: 24px;
      margin-left: 0;
    }

    .overview-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 768px) {
    .welcome-hero {
      padding: 28px 24px;
    }

    .hero-title {
      font-size: 24px;
    }

    .hero-actions {
      flex-wrap: wrap;
    }

    .overview-grid {
      grid-template-columns: minmax(0, 1fr);
    }

    .overview-item {
      border-right: 0;
      border-bottom: 1px solid var(--sp-color-border-default);
    }

    .overview-item:last-child {
      border-bottom: 0;
    }
  }

  .panel-intro-panel {
    background-color: var(--sp-color-surface-container);
    border-radius: 4px;
    overflow-y: auto;
    height: 280px;
  }

  .intro-text {
    color: rgb(var(--sp-color-text-tertiary));
    line-height: 1.8;
    font-size: 14px;
  }

  .feature-card {
    text-align: center;
    padding: 16px 8px;
    border-radius: 6px;
    background-color: var(--sp-color-fill-subtle);
    transition: all 0.3s;
    height: 100%;

    &:hover {
      background-color: var(--sp-color-fill-selected);
    }
  }

  .feature-icon {
    color: var(--sp-primary-6);
    margin-bottom: 8px;
  }

  .feature-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--sp-color-text-primary);
    margin-bottom: 4px;
  }

  .feature-desc {
    font-size: 12px;
    color: rgb(var(--sp-color-text-tertiary));
    line-height: 1.5;
  }

  /* 底部三列等宽等高：任务实例/执行统计/快捷操作各占三分之一；
     卡片撑满面板，任意数据态下三列底缘齐平、视觉样式一致。 */
  .bottom-col {
    display: flex;
    flex-direction: column;
  }

  .task-panel,
  .stats-panel,
  .quick-panel {
    flex: 1 1 auto;
    height: auto;
  }

  .moduler-wrap {
    border-radius: 4px;
    background-color: var(--sp-color-surface-container);
  }
</style>
