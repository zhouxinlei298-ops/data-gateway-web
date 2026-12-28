<script setup lang="ts">
  import { onBeforeUnmount, onMounted, ref } from 'vue';

  /** 功能全景：三个顶栏分组，每一项都是管理控制台里的一个菜单，括号里是它的主要字段。 */
  const GROUPS: Readonly<{ name: string; items: readonly string[] }[]> = [
    {
      name: '日常管理',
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
      items: ['短信中心（短信配置、短信模板、租户挂载）', '租户管理', '缓存管理', '字典管理', '用户设置'],
    },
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
      <div class="section-head">
        <h2 id="features-h" data-reveal="heading">三个分组，<em class="lp-key">二十个</em>菜单</h2>
        <p class="t-lead">下面每一项都是管理控制台里的一个菜单，括号里是它的主要字段。</p>
      </div>
      <div class="lp-matrix" data-reveal="fade">
        <component :is="isNarrow ? 'details' : 'div'" v-for="group in GROUPS" :key="group.name" class="lp-matrix__group">
          <component :is="isNarrow ? 'summary' : 'h3'" class="lp-matrix__head">
            <span>{{ group.name }}</span>
            <span class="lp-matrix__count">{{ group.items.length }} 项</span>
          </component>
          <ul>
            <li v-for="item in group.items" :key="item">{{ item }}</li>
          </ul>
        </component>
      </div>
    </div>
  </section>
</template>
