<script setup lang="ts">
  /** 对外接口、客户端 SDK 与集成。每一条都能在代码里找到：三个路径、两个 SDK 版本、两个短信厂商、两个告警接口。 */
  const FACTS: readonly { name: string; fact: string; code?: string }[] = [
    { name: '第一版入口', fact: '不要求签名', code: 'POST /openapi/exchangeData' },
    { name: '第二版入口', fact: '不要求签名', code: 'POST /openapi/V2/exchangeData' },
    { name: '第三版入口', fact: '需要签名与加密', code: 'POST /openapi/V3/exchangeData' },
    { name: '客户端 SDK', fact: 'Java 8（Spring Boot 2）与 Java 21（Spring Boot 3）两个版本' },
    { name: '短信', fact: '阿里云与腾讯云，按租户挂载短信配置' },
    { name: '告警', fact: '钉钉与企业微信告警接口，只有服务端接口' },
    { name: '源码', fact: '托管在 Gitee 与 GitHub' },
  ];
</script>

<template>
  <section id="openapi" class="section own" data-own="openapi" aria-labelledby="openapi-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="openapi-h" data-reveal="heading">数据交换接口，<em class="lp-key">三个版本</em></h2>
        <p class="t-lead">应用用 HTTP 直接调用，或者引入客户端 SDK。</p>
      </div>
      <dl class="lp-facts" data-reveal="fade">
        <div v-for="item in FACTS" :key="item.name" class="lp-facts__row">
          <dt>{{ item.name }}</dt>
          <dd>
            <code v-if="item.code">{{ item.code }}</code>
            <span v-if="item.code"> · </span>{{ item.fact }}
          </dd>
        </div>
      </dl>
    </div>
  </section>
</template>
