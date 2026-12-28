<script setup lang="ts">
  import { CONSOLE_HREF } from '../links';
  import AppWindow from './AppWindow.vue';

  /**
   * 开场：左侧标题、说明与动作，右侧一个完整的管理控制台窗口。
   * 窗口随页面一起滚动，不做常驻侧栏。
   */
</script>

<template>
  <section class="ts-exploded lp-hero" aria-labelledby="hero-title">
    <nav class="menu" data-ts-menu aria-label="主导航">
      <a class="menu__home" rel="home" href="#top">
        <img class="menu__logo" src="/landing/dgw-logo.svg" alt="" width="28" height="28" />
        <span>数据网关</span>
      </a>
      <a href="#features">功能全景</a>
      <a href="#exchange">数据交换</a>
      <a href="#modes">映射模式</a>
      <a href="#next" data-ts-keep>接入步骤</a>
    </nav>

    <h1 id="hero-title" class="title ts-title"
      ><span class="lp-keep">一个网关，</span><em class="lp-key">打通上下游</em><span class="lp-keep">所有系统</span></h1
    >

    <p class="context">统一接入外部应用推送的数据，校验、转换之后按转换任务分发到目标应用，响应沿原路返回。</p>

    <div class="action"
      ><a class="ts-button" :href="CONSOLE_HREF"><span>进入管理控制台</span></a></div
    >

    <div class="work hero-window">
      <AppWindow view="apps" />
    </div>
  </section>
</template>
