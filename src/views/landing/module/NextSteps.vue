<script setup lang="ts">
  import { CONSOLE_HREF, SERVER_REPOS, WEB_REPOS } from '../links';

  /** 接入一个应用要做的四件事，每一步都对应管理控制台里的一个页面。 */
  const STEPS: Readonly<{ title: string; text: string }[]> = [
    { title: '登记应用', text: '在「应用列表」里新建应用，填写应用类型、接入协议和服务端点 URL。' },
    { title: '定契约', text: '在「数据模型」里定义数据元，在「数据资源」里登记源资源与目标资源。' },
    { title: '配规则与任务', text: '在「值映射管理」「映射规则管理」里配好转换规则，再用「任务管理」组合成一次交换。' },
    { title: '发起调用', text: '应用调用 exchangeData；在「任务实例」里看执行结果，失败的实例可以重试。' },
  ];
</script>

<template>
  <section id="next" class="section own ground-inverse bg-deep" data-own="next" aria-labelledby="next-h">
    <div class="wrap">
      <div class="section-head">
        <p class="lp-sec-tag">08 · 四步接入</p>
        <h2 id="next-h" data-reveal="heading"><em class="lp-key">四步</em><span class="lp-keep">接入一个应用</span></h2>
      </div>
      <div class="grid">
        <ol class="span-12 lp-next">
          <li v-for="(step, index) in STEPS" :key="step.title" class="lp-next__step">
            <span class="lp-next__num">{{ index + 1 }}</span>
            <div class="lp-next__text">
              <h3>{{ step.title }}</h3>
              <p>{{ step.text }}</p>
            </div>
          </li>
        </ol>
        <div class="span-12 lp-close">
          <p class="lp-close__note">下一步：进入管理控制台，从第 1 步开始。</p>
          <a class="ts-button lp-close__btn" :href="CONSOLE_HREF"><span>进入管理控制台</span></a>
        </div>
        <dl class="span-12 lp-repos">
          <div class="lp-repos__group">
            <dt>前端源码</dt>
            <dd>
              <a
                v-for="repo in WEB_REPOS"
                :key="repo.href"
                class="lp-repos__link"
                :href="repo.href"
                target="_blank"
                rel="noopener noreferrer"
              >
                <img class="lp-repos__logo" :src="repo.icon" alt="" width="18" height="18" />
                <span>{{ repo.name }}</span
                ><small>{{ repo.label }}</small>
              </a>
            </dd>
          </div>
          <div class="lp-repos__group">
            <dt>后端源码</dt>
            <dd>
              <a
                v-for="repo in SERVER_REPOS"
                :key="repo.href"
                class="lp-repos__link"
                :href="repo.href"
                target="_blank"
                rel="noopener noreferrer"
              >
                <img class="lp-repos__logo" :src="repo.icon" alt="" width="18" height="18" />
                <span>{{ repo.name }}</span
                ><small>{{ repo.label }}</small>
              </a>
            </dd>
          </div>
        </dl>
      </div>
    </div>
  </section>
</template>
