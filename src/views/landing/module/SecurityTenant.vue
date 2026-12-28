<script setup lang="ts">
  const SECURITY: readonly { name: string; fact: string }[] = [
    { name: '签名', fact: '签名算法 SPARK1-HMAC-SHA256，密钥版本随请求头携带' },
    { name: '防重放', fact: '校验时间戳与随机数，同一随机数在有效期内不可重复使用' },
    { name: '加密', fact: '请求体按数据资源配置用国密 SM4 加密' },
    { name: '访问规则', fact: '按应用规则里的 IP 网段放行来源地址' },
  ];
  const TENANT: readonly { name: string; fact: string }[] = [
    { name: '按租户隔离', fact: '应用、数据资源、规则、任务按租户标识隔离' },
    { name: '全局与授权', fact: '数据模型全局维护，按租户范围授权；映射规则与规则模板全局共享' },
    { name: '签名密钥', fact: '每个租户一套签名密钥，密钥始终遮蔽显示' },
    { name: '短信', fact: '短信中心按租户挂载短信配置，支持阿里云与腾讯云' },
  ];
</script>

<template>
  <section id="security" class="section own" data-own="security" aria-labelledby="security-h">
    <div class="wrap">
      <div class="section-head">
        <p class="lp-sec-tag">06 · 安全与租户</p>
        <h2 id="security-h" data-reveal="heading"><span class="lp-keep">签名、加密与</span><em class="lp-key">租户隔离</em></h2>
        <p class="t-lead">数据面按应用身份验签解密，管理面按租户隔离配置。</p>
      </div>

      <div class="grid lp-split lp-block">
        <div class="span-5 start-1 lp-split__copy">
          <h3>数据面：先验身份，再看数据</h3>
          <dl class="lp-facts lp-facts--stack">
            <div v-for="item in SECURITY" :key="item.name" class="lp-facts__row">
              <dt>{{ item.name }}</dt>
              <dd>{{ item.fact }}</dd>
            </div>
          </dl>
        </div>
        <div class="span-7 start-6 lp-split__win lp-config-brief">
          <p class="lp-config-brief__label">管理控制台 · 签名密钥</p>
          <ul
            ><li v-for="item in SECURITY" :key="item.name"
              ><b>{{ item.name }}</b
              ><span>{{ item.fact }}</span></li
            ></ul
          >
        </div>
      </div>

      <div class="grid lp-split lp-block">
        <div class="span-7 start-1 lp-split__win lp-config-brief">
          <p class="lp-config-brief__label">管理控制台 · 租户管理</p>
          <ul
            ><li v-for="item in TENANT" :key="item.name"
              ><b>{{ item.name }}</b
              ><span>{{ item.fact }}</span></li
            ></ul
          >
        </div>
        <div class="span-5 start-8 lp-split__copy">
          <h3>管理面：每个租户各管各的</h3>
          <dl class="lp-facts lp-facts--stack">
            <div v-for="item in TENANT" :key="item.name" class="lp-facts__row">
              <dt>{{ item.name }}</dt>
              <dd>{{ item.fact }}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  </section>
</template>
