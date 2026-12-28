<script setup lang="ts">
  import { computed, ref, watch } from 'vue';
  import { beatOf, useScrollProgress } from './use-stage';
  import type { WindowView } from './window-data';
  import { setLandingWindowView } from './window-state';

  /** 一次数据交换经过的六步，每步对应窗口的一个视图（都是管理控制台里的真实页面）。 */
  const STEPS: Readonly<{ view: WindowView; title: string; text: string }[]> = [
    {
      view: 'iprule',
      title: '来源 IP 校验',
      text: '请求到达，先按「应用规则」里登记的 IP 网段核对来源地址。',
    },
    {
      view: 'apps',
      title: '应用识别',
      text: '按请求头里的应用 ID 找到接入应用，读取它的数据资源、接入协议和服务端点 URL。',
    },
    {
      view: 'signature',
      title: '签名验证与解密',
      text: '第三版入口要求签名，时间戳与随机数防止重放；请求体按数据资源配置用国密 SM4 解密。',
    },
    {
      view: 'mapping',
      title: '结构校验与字段映射',
      text: '按数据模型核对结构，再做字段映射；请求方向与响应方向分别配置。',
    },
    {
      view: 'task',
      title: '按转换任务分发',
      text: '转换任务把源应用、目标应用、数据模型和转换配置组合成一次交换，一对多并行分发。',
    },
    {
      view: 'instance',
      title: '响应返回与运行数据',
      text: '响应沿原路转换后返回；运行数据经消息队列异步落库，失败的实例可以重试。',
    },
  ];

  // 固定舞台：宽屏上窗口钉在原位，每滚动半屏换一步；其余环境每一步各带一个窗口，纵向排列。
  const track = ref<HTMLElement | null>(null);
  /** 固定舞台每一步占多少滚动距离（与 sections.css 里 .lp-stages.is-pinned 的轨道高度保持一致）。 */
  const BEAT = 0.5;
  const { progress, pinnable } = useScrollProgress(track, () => STEPS.length * BEAT * window.innerHeight);
  const stepIndex = computed(() => beatOf(progress.value, STEPS.length));
  const current = computed(() => STEPS[stepIndex.value] ?? STEPS[0]);
  watch(current, (step) => setLandingWindowView(step.view), { immediate: true });
</script>

<template>
  <section
    id="exchange"
    ref="track"
    class="own lp-stages"
    :class="{ 'is-pinned': pinnable }"
    :style="{ '--beats': STEPS.length }"
    data-own="stages"
    aria-labelledby="exchange-h"
  >
    <div class="lp-stages__stage">
      <div class="lp-stages__wrap">
        <div class="lp-stages__copy">
          <p class="lp-sec-tag">03 · 交换流程</p>
          <h2 id="exchange-h" class="lp-stages__heading"><span class="lp-keep">一次数据交换，</span><em class="lp-key">六步</em>走完</h2>
          <ol class="lp-steps">
            <li
              v-for="(step, index) in STEPS"
              :key="step.view"
              class="lp-step"
              :class="{ 'is-on': index === stepIndex, 'is-past': index < stepIndex }"
              :aria-current="index === stepIndex ? 'step' : undefined"
            >
              <div class="lp-step__text">
                <span class="lp-step__num">{{ index + 1 }}</span>
                <h3>{{ step.title }}</h3>
                <p>{{ step.text }}</p>
              </div>
              <div v-if="!pinnable" class="lp-step__win" aria-hidden="true">
                <span>{{ step.view }}</span>
                <b>页面级窗口将切换到这一步</b>
              </div>
            </li>
          </ol>
        </div>
        <div v-if="pinnable" class="lp-stages__pin" aria-hidden="true">
          <span class="lp-stage-sync">示例窗口已切换到：{{ current.title }}</span>
        </div>
      </div>
    </div>
  </section>
</template>
