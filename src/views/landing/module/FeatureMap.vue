<script setup lang="ts">
  import AppWindow from './AppWindow.vue';
  import { onBeforeUnmount, onMounted, ref } from 'vue';

  /** 功能全景：三个顶栏分组，每一项都是管理控制台里的一个菜单，括号里是它的主要字段。 */
  const GROUPS: Readonly<{ name: string; lead: string; items: readonly string[] }[]> = [
    {
      name: '日常管理',
      lead: '从任务配置到实例运行，日常交换状态集中在一个分组里。',
      items: [
        '欢迎页（数量统计、任务执行统计、快捷入口）',
        '仪表盘（调用趋势、任务耗时）',
        '任务管理（应用链路、转换配置）',
        '任务实例（资源形式、重试次数、日志、重试）',
        '工作流配置（版本、编排连线、三步向导、创建新版本）',
        '工作流实例',
        '发送记录',
      ],
    },
    {
      name: '网关配置',
      lead: '应用、模型、资源与规则在这里组成可执行的数据交换契约。',
      items: [
        '数据模型（模型编码、租户范围、数据元）',
        '数据资源（所属应用、资源角色、入参与出参字段、操作类型）',
        '值映射管理（源值 → 目标值）',
        '映射规则管理（规则类型）',
        '规则模板管理',
        '应用列表（应用类型、接入协议、服务端端点 URL）',
        '应用规则（IP 网段、端口范围）',
        '签名密钥（签名算法、密钥版本）',
      ],
    },
    {
      name: '平台配置',
      lead: '租户、缓存、字典与短信配置支撑多租户运行。',
      items: ['短信中心（短信配置、短信模板、租户挂载）', '租户管理', '缓存管理', '字典管理', '用户设置'],
    },
  ];
  const STATS: Readonly<{ value: string; unit: string; note: string }[]> = [
    { value: '11', unit: '个过滤器', note: '从来源 IP 校验到响应处理，数据面链路上依次执行的 11 个过滤器' },
    { value: '4', unit: '类映射规则', note: '默认值、条件判断、组合拼接、类型转换，请求与响应两个方向分别配置' },
    { value: '3', unit: '个对外入口', note: 'exchangeData 的 V1、V2、V3，第三版入口需要签名' },
    { value: '20', unit: '个管理菜单', note: '日常管理、网关配置、平台配置三个顶栏分组下的全部菜单' },
  ];

  // 手机上每组是一个可展开的折叠项（默认收起），桌面是普通的标题加列表。
  const NARROW_QUERY = '(max-width: 760px)';
  const narrowMedia = window.matchMedia(NARROW_QUERY);
  const isNarrow = ref(narrowMedia.matches);
  const syncNarrow = () => {
    isNarrow.value = narrowMedia.matches;
  };
  onMounted(() => narrowMedia.addEventListener('change', syncNarrow));
  onBeforeUnmount(() => narrowMedia.removeEventListener('change', syncNarrow));
</script>

<template>
  <section id="features" class="section own" data-own="features" aria-labelledby="features-h">
    <div class="wrap">
      <div class="lp-stats" aria-label="可数的功能规模">
        <ul class="lp-stats__wrap">
          <li v-for="stat in STATS" :key="stat.unit" class="lp-stats__item">
            <p class="lp-stats__figure">
              <b>{{ stat.value }}</b>
              <span>{{ stat.unit }}</span>
            </p>
            <p class="lp-stats__note">{{ stat.note }}</p>
          </li>
        </ul>
      </div>
      <div class="section-head">
        <p class="lp-sec-tag">01 · 功能全景</p>
        <h2 id="features-h" data-reveal="heading"><span class="lp-keep">三个分组，</span><em class="lp-key">二十个</em>菜单</h2>
        <p class="t-lead">下面每一项都是管理控制台里的一个菜单，括号里是它的主要字段。</p>
      </div>
      <div class="lp-trio" data-reveal="fade">
        <component :is="isNarrow ? 'details' : 'div'" v-for="(group, index) in GROUPS" :key="group.name" class="lp-trio__card">
          <component :is="isNarrow ? 'summary' : 'h3'" class="lp-trio__head">
            <span class="lp-trio__num">0{{ index + 1 }}</span>
            <span>{{ group.name }}</span>
            <span class="lp-trio__count">{{ group.items.length }} 项</span>
          </component>
          <p class="lp-trio__lead">{{ group.lead }}</p>
          <dl class="lp-facts lp-facts--stack">
            <div v-for="item in group.items" :key="item" class="lp-facts__row">
              <dt>{{ item.split('（')[0] }}</dt>
              <dd>{{ item }}</dd>
            </div>
          </dl>
        </component>
      </div>
      <div class="lp-panel" data-reveal="fade">
        <AppWindow view="apps" />
      </div>
    </div>
  </section>
</template>
