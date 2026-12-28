<script setup lang="ts">
  import { CONSOLE_HREF } from '../links';
  import MappingCard from './MappingCard.vue';
  import SignatureCard from './SignatureCard.vue';
  import { MAPPING_MODES } from './window-data';

  /**
   * 开场：一个应用窗口和它的两个部件（签名密钥、字段映射）。
   * 窗口与部件卡并排、互不遮挡；标题留在窗口外面，桌面端排成一行。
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

    <div class="work hero-cards" aria-label="窗口里的两个配置示例">
      <div class="hero-card">
        <span class="xas__name">签名密钥</span>
        <div class="hero-card__surface"><SignatureCard /></div>
      </div>
      <div class="hero-card">
        <span class="xas__name">字段映射</span>
        <div class="hero-card__surface"><MappingCard :mode="MAPPING_MODES[0]" /></div>
      </div>
    </div>

    <h1 id="hero-title" class="title ts-title"
      ><span class="lp-keep">一个网关，</span><em class="lp-key">打通上下游</em><span class="lp-keep">所有系统</span></h1
    >

    <div class="side">
      <p class="context">统一接入外部应用推送的数据，校验、转换之后按转换任务分发到目标应用，响应沿原路返回。</p>
      <div class="action"
        ><a class="ts-button" :href="CONSOLE_HREF"><span>进入管理控制台</span></a></div
      >
    </div>
  </section>
</template>
