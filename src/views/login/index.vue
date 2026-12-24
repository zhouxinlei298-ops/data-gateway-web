<template>
  <div class="login">
    <header class="login-header">
      <SpNavBar class="login-navbar" :show-mobile-toggle="false">
        <template #brand>
          <img class="brand-mark" :src="logoUrl" alt="数据网关" width="30" height="30" />
          <span class="brand-name">{{ loginTitle }}</span>
        </template>
        <template #actions>
          <li class="header-status"><SpIcon class="header-status-icon" name="icon-check-circle-fill" /> 安全连接</li>
          <li>
            <SpThemeToggle :theme="theme" @toggle="toggleTheme" />
          </li>
        </template>
      </SpNavBar>
    </header>
    <main class="layout-content">
      <!-- 背景装饰层（底色渐变/细网格/节点网络/数据脉冲/光晕/漂浮几何/光粒子/噪点/鼠标视差）
           全量内聚在 LoginBackground 组件内，取代旧 SVG 插画场景层（含 SMIL/静态降级）。 -->
      <LoginBackground />
      <!-- 左侧品牌视觉：原型同款文案结构（眉标胶囊/渐变强调标题/副标题/三项统计）；
           内容层不参与视差，窄屏随背景装饰一起收起 -->
      <div class="layout-stage">
        <section class="visual">
          <div class="visual-eyebrow">
            <SpIcon class="visual-eyebrow-icon" name="icon-swap" />
            企业级多租户数据交换中枢
          </div>
          <div class="visual-title">一个网关<br /><em>打通上下游</em>所有系统</div>
          <p class="visual-sub">异构系统按各自格式推数进来，规则映射引擎清洗为标准数据，可插拔执行器并行分发到多个目标系统。</p>
          <div class="visual-stats">
            <div class="stat"><b>映射</b><span>字段级转换</span></div>
            <div class="stat"><b>分发</b><span>一对多并行</span></div>
            <div class="stat"><b>隔离</b><span>多租户安全</span></div>
          </div>
        </section>
        <LoginForm class="login-card" />
      </div>
    </main>
    <SpFooter :links="footerItems" />
  </div>
</template>

<script lang="ts" setup>
  import logoUrl from '@/assets/icons/logo.svg?url';
  import { SpFooter, SpNavBar, SpThemeToggle } from '@sparkzxl/ui-components';
  import { useAppStore } from '@/store';
  import LoginForm from './module/LoginForm.vue';
  import LoginBackground from './module/LoginBackground.vue';

  const appStore = useAppStore();
  const loginTitle = import.meta.env.VITE_APP_TITLE;
  const fullYear = new Date().getFullYear();
  const footerItems = [{ label: `关于 ${loginTitle}` }, { label: '隐私政策' }, { label: `Copyright © sparkzxl ${fullYear}` }];
  const theme = computed<'light' | 'dark'>(() => (appStore.theme === 'dark' ? 'dark' : 'light'));

  const toggleTheme = () => {
    appStore.toggleTheme(theme.value !== 'dark');
  };
</script>

<style lang="less" scoped>
  .login {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background-color: rgb(var(--sp-primary-rgb-3));
  }

  /* 暗色：只认 html[data-theme='dark'] 标记，不篡改全局 token。
     ⚠️ 禁用 `:global(:root[data-theme='dark']) X` 前缀写法——scoped 编译会把它
     塌缩成裸 `:root[data-theme='dark']`，background 直接挂根元素，
     污染登录后的整个应用（背景被复写成蓝色的同类事故来源）。 */
  [data-theme='dark'] .login {
    background-color: #10284f;
  }

  .login-header {
    height: var(--sp-navbar-height, 60px);
    flex: none;
  }

  .login-navbar {
    --sp-navbar-bg: var(--sp-color-surface-container);
    --sp-navbar-border: var(--sp-color-border-default);
    --sp-navbar-text-primary: var(--sp-color-text-primary);
    --sp-navbar-text-secondary: var(--sp-color-text-secondary);
    --sp-navbar-text-tertiary: var(--sp-color-text-tertiary);
    --sp-navbar-action-hover-bg: var(--sp-color-fill-selected);
    --sp-navbar-control-border: var(--sp-color-border-default);
    --sp-theme-toggle-color: var(--sp-color-text-secondary);
    --sp-theme-toggle-hover-color: var(--sp-color-text-primary);
    --sp-theme-toggle-hover-bg: var(--sp-color-fill-selected);
  }

  /* 暗色下顶栏与登录后壳顶栏同源：跟随业务侧 --sp-shell-topbar-*（#17171a 系），
     登录页与登录后的顶部观感一致。必须顶层书写，勿用 :global 前缀嵌套（会塌缩挂根）。 */
  [data-theme='dark'] .login-navbar {
    --sp-navbar-bg: var(--sp-shell-topbar-bg);
    --sp-navbar-border: var(--sp-shell-topbar-border);
    --sp-navbar-text-primary: var(--sp-shell-topbar-text);
    --sp-navbar-text-secondary: var(--sp-shell-topbar-text-secondary);
    --sp-navbar-text-tertiary: var(--sp-shell-topbar-text-tertiary);
    --sp-navbar-action-hover-bg: var(--sp-shell-topbar-action-hover-bg);
    --sp-navbar-control-border: var(--sp-shell-topbar-control-border);
    --sp-theme-toggle-color: var(--sp-shell-topbar-text-secondary);
    --sp-theme-toggle-hover-color: var(--sp-shell-topbar-text);
    --sp-theme-toggle-hover-bg: var(--sp-shell-topbar-action-hover-bg);
  }

  .brand-mark {
    flex: none;
  }

  .brand-name {
    overflow: hidden;
    color: var(--sp-navbar-text-primary, #fff);
    font-size: 16px;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .header-status {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: var(--sp-color-text-secondary);
    font-size: 12px;
    white-space: nowrap;
  }

  .header-status-icon {
    color: #12b76a;
  }

  .layout-content {
    /* 背景（底色渐变/装饰层/视差）在 LoginBackground 组件内；
       本元素只负责承载全幅背景：内容舞台单独收敛，保证 14/16/27 寸屏幕都完整居中展示。 */
    position: relative;
    flex: 1 1 auto;
    display: flex;
    align-items: center;
    width: 100%;
    min-height: 0;
    overflow: hidden;
  }

  .layout-stage {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    width: min(100%, 1760px);
    min-height: 0;
    margin: 0 auto;
    padding: 38px clamp(28px, 6vw, 96px) 48px;
    box-sizing: border-box;

    /* 左侧品牌视觉（原型同款）：位于背景层之上、卡片之下，不参与视差。 */
    .visual {
      position: relative;
      z-index: 1;
      flex: 1.15;
      display: flex;
      flex-direction: column;
      justify-content: center;
      min-width: 0;
      padding: 0 24px 0 96px;
    }

    .visual-eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      align-self: flex-start;
      padding: 6px 13px;
      border: 1px solid var(--sp-primary-alpha-20);
      border-radius: 13px;
      background: var(--sp-primary-alpha-10);
      color: rgb(var(--sp-primary-rgb-6));
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.02em;
    }

    .visual-eyebrow-icon {
      font-size: 13px;
    }

    .visual-title {
      margin-top: 32px;
      color: var(--sp-color-text-primary);
      font-size: 46px;
      font-weight: 700;
      line-height: 54px;

      em {
        font-style: normal;
        background: var(--sp-primary-gradient);
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
      }
    }

    .visual-sub {
      max-width: 540px;
      margin: 26px 0 0;
      color: var(--sp-color-text-secondary);
      font-size: 16px;
      line-height: 28px;
    }

    .visual-stats {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 140px));
      gap: 14px;
      margin-top: 40px;
    }

    .stat {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 84px;
      border: 1px solid var(--sp-color-border-default);
      border-radius: 16px;
      background: color-mix(in srgb, var(--sp-color-surface-container) 72%, transparent);
      text-align: center;
    }

    .stat b {
      display: block;
      color: var(--sp-color-text-primary);
      font-size: 20px;
      font-weight: 700;
      line-height: 24px;
    }

    .stat span {
      margin-top: 7px;
      color: var(--sp-color-text-tertiary);
      font-size: 11px;
      line-height: 16px;
    }

    .login-card {
      position: relative;
      z-index: 3;
    }

    @media (max-width: 1280px) {
      .visual {
        padding-left: 64px;
      }

      .visual-title {
        font-size: 38px;
        line-height: 46px;
      }

      .visual-sub {
        font-size: 15px;
      }
    }

    @media (max-width: 1000px) {
      /* 窄屏收掉左侧权重（品牌视觉，装饰层由 LoginBackground 自收），卡片居中；
         左内边距恢复与右侧对称，保证卡片真居中。 */
      justify-content: center;
      padding-left: clamp(28px, 8vw, 96px);

      .visual {
        display: none;
      }
    }

    /* 14 寸浏览器视口可能收缩到 880px 内；收窄纵向留白，并保留上下完整展示空间。 */
    @media (max-height: 880px) {
      padding-top: 20px;
      padding-bottom: 20px;
    }
  }

  /* 暗色文案块适配：eyebrow 胶囊换暗底；背景装饰的暗色契约在 LoginBackground 组件内。
     ⚠️ 主题作用域规则统一用 [data-theme='dark'] 前缀（塌缩安全）。 */
  [data-theme='dark'] .layout-content .visual-eyebrow {
    border-color: var(--sp-primary-alpha-30);
    background: var(--sp-primary-alpha-14);
  }
</style>
