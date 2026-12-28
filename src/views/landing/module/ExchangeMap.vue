<script setup lang="ts">
  /**
   * 关系图：源应用 → 数据网关 → 多个目标应用。
   * 内容与工作区文档库里的 archify 架构图同源（docs/data-gateway/process/landing-exchange-overview）。
   */
  const SOURCES: Readonly<{ label: string; icon: string; sub: string }[]> = [
    { label: '源应用 A', icon: 'ui:server', sub: '提供数据' },
    { label: '源应用 B', icon: 'ui:smartphone', sub: '提供数据' },
    { label: '源应用 C', icon: 'ui:globe', sub: '提供数据' },
  ];
  const TARGETS: Readonly<{ label: string; icon: string; sub: string }[]> = [
    { label: '目标应用 1', icon: 'ui:building-2', sub: '接收数据' },
    { label: '目标应用 2', icon: 'ui:activity', sub: '接收数据' },
    { label: '目标应用 3', icon: 'ui:scroll-text', sub: '接收数据' },
  ];
  const ALT =
    '源应用把数据推送到数据网关；网关依次完成来源 IP 校验、应用识别、签名验证、数据解密、结构校验与字段映射，再按转换任务并行分发到多个目标应用；响应沿原路转换后返回源应用，运行数据异步落库。';
  const spec = JSON.stringify({
    layout: 'bowtie',
    alt: ALT,
    sources: SOURCES,
    // 核心用主色（组件默认是墨色方块），与连线、光点和页面的蓝白体系统一
    core: { label: '数据网关', icon: 'ui:shield-check', tone: 'accent' },
    targets: TARGETS,
  });
  const sourceNames = SOURCES.map((item) => item.label).join('、');
  const targetNames = TARGETS.map((item) => item.label).join(' · ');

  /** 数据面链路上依次执行的 11 个过滤器，按职责分三组。 */
  const CHAIN: Readonly<{ name: string; items: readonly { no: number; title: string; note: string }[] }[]> = [
    {
      name: '前置校验',
      items: [
        { no: 1, title: '来源 IP 校验', note: '按应用规则里的 IP 网段核对来源地址' },
        { no: 2, title: '应用识别', note: '按应用 ID 找到接入应用，写入租户标识' },
        { no: 3, title: '签名验证', note: '第三版入口验签：时间戳、随机数、密钥版本' },
        { no: 4, title: '数据解密', note: '按数据资源配置用国密 SM4 解密请求体' },
        { no: 5, title: '结构校验', note: '按数据模型核对结构与字段类型' },
      ],
    },
    {
      name: '转换与执行',
      items: [
        { no: 6, title: '工作流触发解析', note: '命中触发规则时，按工作流版本编排节点' },
        { no: 7, title: '转换任务与请求映射', note: '查转换任务，执行请求方向的字段映射' },
        { no: 8, title: '并行分发', note: '一对多并行调用目标应用' },
        { no: 9, title: '运行数据投递', note: '运行数据经消息队列异步落库' },
      ],
    },
    {
      name: '响应组装',
      items: [
        { no: 10, title: '响应提取', note: '取出各目标应用的响应，失败即报错' },
        { no: 11, title: '响应处理', note: '解密、映射、重新加密后返回调用方' },
      ],
    },
  ];
</script>

<template>
  <section id="map" class="section own" data-own="map" aria-labelledby="map-h">
    <div class="wrap">
      <div class="section-head">
        <p class="lp-sec-tag">02 · 数据交换</p>
        <h2 id="map-h" data-reveal="heading"><em class="lp-key">源应用</em>进，<span class="lp-keep">多个目标应用</span>出</h2>
        <p class="t-lead">每个源应用只接网关一处。网关按转换任务把数据并行分发到多个目标应用，响应沿原路转换后返回。</p>
      </div>
      <div class="lp-diagram">
        <div class="dg" role="img" :aria-label="ALT" :data-diagram="spec"></div>
      </div>
      <!-- 手机上关系图只显示图标：图下补一份文字说明（图的 alt 已有完整等价文字，这里对读屏隐藏） -->
      <p class="lp-diagram__legend" aria-hidden="true">
        <span>{{ sourceNames }}</span>
        <b>→ 数据网关 →</b>
        <span>{{ targetNames }}</span>
      </p>

      <h3 class="lp-chain__title">数据面链路上依次执行的 <em class="lp-key">11 个过滤器</em></h3>
      <div class="lp-chain" data-reveal="fade">
        <div v-for="group in CHAIN" :key="group.name" class="lp-chain__group">
          <p class="lp-chain__head">
            <b>{{ group.name }}</b>
            <span>{{ group.items.length }} 个</span>
          </p>
          <ol>
            <li v-for="item in group.items" :key="item.no">
              <span class="lp-chain__no">{{ item.no }}</span>
              <div>
                <b>{{ item.title }}</b>
                <span>{{ item.note }}</span>
              </div>
            </li>
          </ol>
        </div>
      </div>
    </div>
  </section>
</template>
