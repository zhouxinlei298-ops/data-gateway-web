<template>
  <div class="exception-result">
    <div class="exception-result__main">
      <div class="exception-result__code" aria-hidden="true">{{ code }}</div>
      <div class="exception-result__art" aria-hidden="true">
        <!-- 401 · 登录面板与失效时钟 -->
        <svg v-if="code === '401'" viewBox="0 0 480 320">
          <ellipse class="ill-ground" cx="240" cy="266" rx="172" ry="26" />
          <rect class="ill-card" x="150" y="74" width="180" height="176" rx="14" />
          <circle class="ill-tint" cx="240" cy="124" r="22" />
          <circle class="ill-primary-soft" cx="240" cy="118" r="8" />
          <path class="ill-primary-soft" d="M226 134c2-8 8-12 14-12s12 4 14 12" />
          <rect class="ill-tint" x="176" y="160" width="128" height="16" rx="8" />
          <rect class="ill-tint" x="176" y="184" width="128" height="16" rx="8" />
          <rect class="ill-primary" x="176" y="212" width="128" height="20" rx="10" />
          <g transform="translate(340 92)">
            <g class="ill-float">
              <circle class="ill-accent" cx="0" cy="0" r="24" />
              <circle class="ill-card" cx="0" cy="0" r="18" />
              <path class="ill-qmark" d="M0 -9 V0 L6 4" />
            </g>
          </g>
          <g>
            <g class="ill-float-slow">
              <circle class="ill-primary-soft" cx="112" cy="150" r="4" />
              <circle class="ill-tint" cx="424" cy="224" r="6" />
            </g>
          </g>
        </svg>

        <!-- 404 · 迷航的纸飞机 -->
        <svg v-else-if="code === '404'" viewBox="0 0 480 320">
          <ellipse class="ill-ground" cx="240" cy="262" rx="172" ry="26" />
          <g>
            <g class="ill-float-slow">
              <circle class="ill-card" cx="92" cy="120" r="30" />
              <path class="ill-qmark" d="M83 112c0-7 6-12 13-12s12 5 12 10c0 7-5 8-8 13" />
              <circle class="ill-primary" cx="99" cy="136" r="3" />
            </g>
          </g>
          <path class="ill-dash" d="M66 214C126 156 186 256 246 202S330 136 384 164" />
          <g transform="translate(352 96)">
            <g class="ill-float">
              <polygon class="ill-accent" points="0,30 76,0 32,40" />
              <polygon class="ill-accent-deep" points="32,40 76,0 40,58" />
            </g>
          </g>
          <g>
            <g class="ill-float-slow">
              <circle class="ill-primary-soft" cx="196" cy="84" r="4" />
              <circle class="ill-tint" cx="428" cy="222" r="6" />
            </g>
          </g>
        </svg>

        <!-- 403 · 盾牌与挂锁 -->
        <svg v-else-if="code === '403'" viewBox="0 0 480 320">
          <ellipse class="ill-ground" cx="240" cy="266" rx="172" ry="26" />
          <rect class="ill-card" x="146" y="66" width="188" height="158" rx="14" />
          <line class="ill-line" x1="170" y1="100" x2="266" y2="100" />
          <line class="ill-line" x1="170" y1="126" x2="240" y2="126" />
          <path class="ill-tint" d="M240 116 L314 138 V194 C314 238 283 262 240 276 C197 262 166 238 166 194 V138 Z" />
          <path class="ill-stroke-primary" d="M240 116 L314 138 V194 C314 238 283 262 240 276 C197 262 166 238 166 194 V138 Z" />
          <path class="ill-shackle" d="M227 196v-13a13 13 0 0 1 26 0v13" />
          <rect class="ill-primary" x="214" y="196" width="52" height="38" rx="9" />
          <circle class="ill-keyhole" cx="240" cy="211" r="4.5" />
          <rect class="ill-keyhole" x="238" y="215" width="4" height="10" rx="2" />
          <g transform="translate(356 106) rotate(24)">
            <g class="ill-float">
              <circle cx="0" cy="0" r="9" fill="none" stroke="#f7c948" stroke-width="6" />
              <rect fill="#f7c948" x="8" y="-3" width="34" height="6" rx="3" />
              <rect fill="#f7c948" x="34" y="3" width="6" height="9" rx="2" />
            </g>
          </g>
        </svg>

        <!-- 500 · 检修中的服务器 -->
        <svg v-else-if="code === '500'" viewBox="0 0 480 320">
          <ellipse class="ill-ground" cx="240" cy="266" rx="172" ry="26" />
          <rect class="ill-card" x="150" y="74" width="180" height="176" rx="14" />
          <rect class="ill-tint" x="168" y="92" width="144" height="42" rx="9" />
          <rect class="ill-tint" x="168" y="146" width="144" height="42" rx="9" />
          <rect class="ill-tint" x="168" y="200" width="144" height="42" rx="9" />
          <circle class="ill-primary" cx="188" cy="113" r="5" />
          <line class="ill-line" x1="206" y1="113" x2="292" y2="113" />
          <circle class="ill-muted" cx="188" cy="167" r="5" />
          <line class="ill-line" x1="206" y1="167" x2="292" y2="167" />
          <circle class="ill-primary" cx="188" cy="221" r="5" />
          <line class="ill-line" x1="206" y1="221" x2="292" y2="221" />
          <path class="ill-spark" d="M318 167l14-9-7 12 16-7" />
          <path class="ill-cable" d="M312 232 C348 240 358 216 386 220" />
          <g transform="translate(398 212) rotate(18)">
            <g class="ill-float">
              <rect class="ill-primary" x="0" y="0" width="16" height="24" rx="5" />
              <rect class="ill-primary-soft" x="-7" y="4" width="7" height="5" rx="2" />
              <rect class="ill-primary-soft" x="-7" y="14" width="7" height="5" rx="2" />
            </g>
          </g>
        </svg>
      </div>

      <div class="exception-result__description">{{ description }}</div>
      <div v-if="hint" class="exception-result__hint">{{ hint }}</div>
      <div v-if="$slots.actions" class="exception-result__actions">
        <slot name="actions" />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  /**
   * 异常页通用结果组件：整屏居中排版 + 主题自适应的内联 SVG 插画。
   *
   * <p>插画使用设计令牌着色，明暗主题自动适配；替代原先按 403/404/500 各自维护
   * 的位图与绝对定位布局。动作区通过 actions 插槽注入，页面各自的按钮逻辑保持独立。</p>
   */
  defineOptions({ name: 'ExceptionResult' });

  defineProps<{
    code: '401' | '403' | '404' | '500';
    description: string;
    hint?: string;
  }>();
</script>

<style scoped lang="less">
  .exception-result {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    min-height: 100vh;
    padding: 48px 24px;
    // 主色柔光铺满上下两角，消除大面积空白底的单薄感。
    background:
      radial-gradient(900px 480px at 16% -10%, rgb(var(--sp-primary-rgb-1)) 0%, transparent 55%),
      radial-gradient(900px 480px at 86% 110%, rgb(var(--sp-primary-rgb-1)) 0%, transparent 55%), var(--sp-color-surface-page);
    text-align: center;
  }

  .exception-result__main {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  // 状态码作为视觉锚点：大号主色数字，底部与插画轻微咬合。
  .exception-result__code {
    color: rgb(var(--sp-primary-rgb-2));
    font-size: clamp(96px, 17vw, 176px);
    font-weight: 600;
    letter-spacing: 4px;
    line-height: 1;
    user-select: none;
  }

  .exception-result__art {
    width: min(600px, 88vw);
    // 插画顶部留白较多，负边距让它探进状态码里，压缩纵向空隙。
    margin-top: min(-36px, -6vw);

    svg {
      display: block;
      width: 100%;
      height: auto;
    }
  }

  .exception-result__description {
    margin-top: 8px;
    color: var(--sp-color-text-primary);
    font-size: 20px;
    font-weight: 500;
    line-height: 28px;
  }

  .exception-result__hint {
    max-width: 560px;
    margin-top: 10px;
    color: var(--sp-color-text-tertiary);
    font-size: 15px;
    line-height: 24px;
  }

  .exception-result__actions {
    display: flex;
    gap: 12px;
    margin-top: 32px;
  }

  @media (max-height: 800px) {
    .exception-result__code {
      font-size: clamp(64px, 14vh, 120px);
    }
    .exception-result__art {
      width: min(480px, 80vw);
      margin-top: min(-28px, -5vw);
    }
  }

  // —— 插画配色（全部走设计令牌，明暗主题自动适配；点缀黄为固定品牌色）——
  .ill-ground {
    fill: rgb(var(--sp-primary-rgb-1));
  }
  .ill-card {
    fill: var(--sp-color-surface-container);
    stroke: var(--sp-color-border-default);
    stroke-width: 2;
  }
  .ill-tint {
    fill: rgb(var(--sp-primary-rgb-1));
  }
  .ill-primary {
    fill: rgb(var(--sp-primary-rgb-6));
  }
  .ill-primary-soft {
    fill: rgb(var(--sp-primary-rgb-3));
  }
  .ill-muted {
    fill: var(--sp-color-text-quaternary);
  }
  .ill-line {
    stroke: var(--sp-color-border-weak);
    stroke-width: 4;
    stroke-linecap: round;
  }
  .ill-qmark {
    fill: none;
    stroke: rgb(var(--sp-primary-rgb-6));
    stroke-width: 4.5;
    stroke-linecap: round;
  }
  .ill-dash {
    fill: none;
    stroke: rgb(var(--sp-primary-rgb-3));
    stroke-width: 3.5;
    stroke-dasharray: 1 12;
    stroke-linecap: round;
  }
  .ill-stroke-primary {
    fill: none;
    stroke: rgb(var(--sp-primary-rgb-6));
    stroke-width: 5;
    stroke-linejoin: round;
  }
  .ill-shackle {
    fill: none;
    stroke: rgb(var(--sp-primary-rgb-3));
    stroke-width: 6;
    stroke-linecap: round;
  }
  .ill-keyhole {
    fill: var(--sp-color-surface-container);
  }
  .ill-cable {
    fill: none;
    stroke: rgb(var(--sp-primary-rgb-3));
    stroke-width: 4;
    stroke-linecap: round;
  }
  .ill-spark {
    fill: none;
    stroke: #f7c948;
    stroke-width: 4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .ill-accent {
    fill: #f7c948;
  }
  .ill-accent-deep {
    fill: #eab73a;
  }

  // —— 克制的漂浮动效（外层 g 定位、内层 g 做动画，避免 transform 互相覆盖）——
  .ill-float {
    animation: exception-float 3.2s ease-in-out infinite alternate;
  }
  .ill-float-slow {
    animation: exception-float 4.6s ease-in-out infinite alternate;
  }
  @keyframes exception-float {
    from {
      transform: translateY(0);
    }
    to {
      transform: translateY(-8px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .ill-float,
    .ill-float-slow {
      animation: none;
    }
  }
</style>
