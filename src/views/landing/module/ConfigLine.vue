<script setup lang="ts">
  import AppWindow from './AppWindow.vue';

  /** 配置主线：数据模型 → 数据资源 → 规则 → 任务 → 工作流。每一块的事实都是该页面的字段或选项。 */
  const BLOCKS: Readonly<{
    view: 'model' | 'resource' | 'valuemap' | 'workflow';
    title: string;
    facts: readonly { name: string; fact: string }[];
    flip: boolean;
  }>[] = [
    {
      view: 'model',
      title: '先定契约：数据模型',
      facts: [
        { name: '模型编码', fact: '全局唯一，按应用类型分组' },
        { name: '租户范围', fact: '授权给哪些租户使用' },
        { name: '数据元', fact: '字段编码、名称、类型、路径、必填项' },
      ],
      flip: false,
    },
    {
      view: 'resource',
      title: '再登记数据资源',
      facts: [
        { name: '资源角色', fact: '源资源、目标资源' },
        { name: '操作类型', fact: '新增、修改、查看、删除' },
        { name: '资源字段', fact: '入参字段、请求 Header、出参字段' },
      ],
      flip: true,
    },
    {
      view: 'valuemap',
      title: '规则可以复用',
      facts: [
        { name: '规则类型', fact: '默认值、条件判断、组合拼接、类型转换' },
        { name: '值映射', fact: '一条规则对应多条源值与目标值' },
        { name: '规则模板', fact: '同一模板可绑定多条规则' },
      ],
      flip: false,
    },
    {
      view: 'workflow',
      title: '组合成任务，编排成工作流',
      facts: [
        { name: '版本', fact: '已启用的版本冻结，修改时创建新版本' },
        { name: '配置向导', fact: '触发规则、节点定义、配置完成' },
        { name: '任务实例', fact: '失败的实例可以重试，运行数据异步落库' },
      ],
      flip: true,
    },
  ];
</script>

<template>
  <section id="config" class="section own" data-own="config" aria-labelledby="config-h">
    <div class="wrap">
      <div class="section-head">
        <p class="lp-sec-tag">05 · 配置主线</p>
        <h2 id="config-h" data-reveal="heading">从<em class="lp-key">数据模型</em>到工作流，<span class="lp-keep">一条配置主线</span></h2>
        <p class="t-lead">按这个顺序配好，一次数据交换就能跑起来。</p>
      </div>

      <div v-for="block in BLOCKS" :key="block.view" class="grid lp-split lp-block">
        <div class="lp-split__copy" :class="block.flip ? 'span-5 start-8' : 'span-5 start-1'">
          <h3>{{ block.title }}</h3>
          <dl class="lp-facts lp-facts--stack">
            <div v-for="item in block.facts" :key="item.name" class="lp-facts__row">
              <dt>{{ item.name }}</dt>
              <dd>{{ item.fact }}</dd>
            </div>
          </dl>
        </div>
        <div class="lp-split__win" :class="block.flip ? 'span-7 start-1' : 'span-7 start-6'">
          <AppWindow :view="block.view" />
        </div>
      </div>
    </div>
  </section>
</template>
