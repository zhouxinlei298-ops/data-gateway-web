<script setup lang="ts">
  /** 配置主线：数据模型 → 数据资源 → 规则 → 任务 → 工作流。每一块的事实都是该页面的字段或选项。 */
  const BLOCKS: Readonly<{
    view: 'model' | 'resource' | 'valuemap' | 'workflow';
    title: string;
    text: string;
    facts: readonly { name: string; fact: string }[];
    flip: boolean;
  }>[] = [
    {
      view: 'model',
      title: '先定契约：数据模型',
      text: '数据模型规定一类数据由哪些数据元组成，是数据交换的统一契约。它全局统一维护，按租户范围授权给租户使用。',
      facts: [
        { name: '模型编码', fact: '全局唯一，按应用类型分组' },
        { name: '租户范围', fact: '授权给哪些租户使用' },
        { name: '数据元', fact: '字段编码、字段名称、字段类型、字段路径、必填项' },
      ],
      flip: false,
    },
    {
      view: 'resource',
      title: '再登记数据资源',
      text: '数据资源是应用上一次数据出入的所在。向网关提供数据的是源资源，接收网关数据的是目标资源。',
      facts: [
        { name: '资源角色', fact: '源资源、目标资源' },
        { name: '操作类型', fact: '新增、修改、查看、分页、列表、删除' },
        { name: '资源字段', fact: '入参字段、请求 Header、出参字段' },
      ],
      flip: true,
    },
    {
      view: 'valuemap',
      title: '规则可以复用',
      text: '值映射维护源值与目标值的对照，让含义相同、编码不同的取值互相转换；映射规则定义源字段到目标字段的转换方式；规则模板是可复用的规则参数骨架。',
      facts: [
        { name: '规则类型', fact: '默认值、条件判断、组合拼接、类型转换' },
        { name: '值映射', fact: '一条规则对应多条源值与目标值映射' },
        { name: '规则模板', fact: '同一模板可绑定到多条映射规则' },
      ],
      flip: false,
    },
    {
      view: 'workflow',
      title: '组合成任务，编排成工作流',
      text: '转换任务把源应用、目标应用、数据模型和转换配置组合为一次可执行的交换。工作流按业务流程编排多个处理节点，以版本为单位管理。',
      facts: [
        { name: '版本', fact: '已启用的版本冻结，修改时创建新版本' },
        { name: '配置向导', fact: 'START 触发规则、节点定义、配置完成' },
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
        <p class="t-lead">数据模型、数据资源、规则、任务、工作流，按这个顺序配好，一次数据交换就能跑起来。</p>
      </div>

      <div v-for="block in BLOCKS" :key="block.view" class="grid lp-split lp-block">
        <div class="lp-split__copy" :class="block.flip ? 'span-5 start-8' : 'span-5 start-1'">
          <h3>{{ block.title }}</h3>
          <p class="lp-note">{{ block.text }}</p>
          <dl class="lp-facts lp-facts--stack">
            <div v-for="item in block.facts" :key="item.name" class="lp-facts__row">
              <dt>{{ item.name }}</dt>
              <dd>{{ item.fact }}</dd>
            </div>
          </dl>
        </div>
        <div class="lp-split__win lp-config-brief" :class="block.flip ? 'span-7 start-1' : 'span-7 start-6'">
          <p class="lp-config-brief__label">管理控制台 · {{ block.view }}</p>
          <ul>
            <li v-for="item in block.facts" :key="item.name"
              ><b>{{ item.name }}</b
              ><span>{{ item.fact }}</span></li
            >
          </ul>
        </div>
      </div>
    </div>
  </section>
</template>
