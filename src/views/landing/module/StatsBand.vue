<script setup lang="ts">
  /** 四个数字都能在代码或菜单里数出来：过滤器取自数据面链路的顺序枚举，映射规则取自规则类型枚举，
   *  入口取自对外接口的三个路径，菜单取自三个顶栏分组下的全部菜单。 */
  const STATS: Readonly<{ value: string; unit: string; note: string }[]> = [
    { value: '11', unit: '个过滤器', note: '从来源 IP 校验到响应处理，数据面链路上依次执行的 11 个过滤器' },
    { value: '4', unit: '类映射规则', note: '默认值、条件判断、组合拼接、类型转换，请求与响应两个方向分别配置' },
    { value: '3', unit: '个对外入口', note: 'exchangeData 的 V1、V2、V3，第三版入口需要签名' },
    { value: '20', unit: '个管理菜单', note: '日常管理、网关配置、平台配置三个顶栏分组下的全部菜单' },
  ];
</script>

<template>
  <section class="lp-stats" aria-label="可数的功能规模">
    <ul class="lp-stats__wrap">
      <li v-for="stat in STATS" :key="stat.unit" class="lp-stats__item">
        <p class="lp-stats__figure">
          <b>{{ stat.value }}</b>
          <span>{{ stat.unit }}</span>
        </p>
        <p class="lp-stats__note">{{ stat.note }}</p>
      </li>
    </ul>
  </section>
</template>
