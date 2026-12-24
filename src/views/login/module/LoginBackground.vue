<template>
  <!-- 登录背景装饰层：底色渐变与细网格走 CSS（令牌直连、随主题即时切换），
       动态场景（光晕/节点网络/数据脉冲/漂浮几何/光粒子）走 Canvas 单画布绘制。
       纯装饰、零内容、零 props；品牌色一律从 --sp-primary-rgb-* 变量运行时读取
       （多租户主题切换 / data-theme 切换后自动跟随）。 -->
  <div ref="backdropRef" class="login-backdrop" aria-hidden="true">
    <div class="bg-grid"></div>
    <canvas ref="canvasRef" class="backdrop-canvas"></canvas>
    <!-- 噪点质感层：消除大面积柔和渐变的色带（feTurbulence data-uri，零请求） -->
    <span class="login-noise"></span>
  </div>
</template>

<script lang="ts" setup>
  interface GlowSpec {
    cx: number;
    cy: number;
    r: number;
    alpha: number;
    tone: 5 | 6;
    depth: number;
  }

  interface Particle {
    fx: number;
    startY: number;
    y: number;
    r: number;
    vy: number;
    driftFreq: number;
    driftPhase: number;
    twFreq: number;
    twPhase: number;
  }

  interface Pulse {
    link: number;
    t: number;
    dur: number;
  }

  type Rgb = [number, number, number];
  interface Palette {
    tone5: Rgb;
    tone6: Rgb;
    dark: boolean;
  }

  /** ===== 场景参数集中区：调参只动这里，不动绘制逻辑 ===== */
  const SCENE = {
    /** 视差：鼠标归一化坐标 ∈ [-0.5, 0.5] × depth = 像素位移；lerp 越小越绵 */
    parallaxEase: 0.08,
    /** 多层柔和光晕（cx/cy 为视口分数，r 像素；tone=取几号主色） */
    glows: [
      { cx: 0.07, cy: 0.1, r: 260, alpha: 0.18, tone: 5, depth: 30 },
      { cx: 0.9, cy: 1.02, r: 240, alpha: 0.07, tone: 6, depth: 22 },
      { cx: 0.44, cy: 0.42, r: 170, alpha: 0.13, tone: 5, depth: 16 },
      { cx: 0.2, cy: 0.93, r: 190, alpha: 0.11, tone: 6, depth: 26 },
    ] as GlowSpec[],
    /** 左侧节点网络：box 按视口高度百分比 + 固定纵横比定位，节点坐标为 box 内分数 */
    network: {
      depth: 14,
      aspect: 760 / 800,
      left: 0.04,
      height: 0.88,
      nodes: [
        [0.25, 0.163],
        [0.474, 0.269],
        [0.618, 0.4],
        [0.349, 0.469],
        [0.566, 0.581],
        [0.211, 0.619],
        [0.487, 0.769],
      ] as [number, number][],
      nodeR: [5, 4, 4.5, 4, 5, 4, 3.5],
      links: [
        [0, 1],
        [1, 2],
        [2, 4],
        [4, 6],
        [0, 3],
        [3, 4],
        [3, 5],
        [5, 6],
        [1, 3],
      ] as [number, number][],
      linkAlpha: 0.2,
      nodeAlpha: 0.6,
    },
    /** 数据脉冲：沿链路流动的光点——网关「任务/API 调用流转」的视觉隐喻 */
    pulses: { concurrent: 4, minDur: 1.6, maxDur: 2.6, r: 2.5, alpha: 0.75 },
    /** 低透明度漂浮几何（left/top/bottom 为视口分数，等价原 CSS 定位） */
    shapes: {
      depth: 26,
      ring: { left: 0.44, top: 0.15, size: 150, alpha: 0.3 },
      ringSm: { left: 0.3, bottom: 0.24, size: 64, alpha: 0.28 },
      square: { left: 0.21, bottom: 0.18, size: 76, radius: 20, alpha: 0.14 },
      diamond: { left: 0.15, top: 0.26, size: 48, radius: 14, rotate: Math.PI / 6, alpha: 0.14 },
      dots: [
        { left: 0.38, top: 0.4, size: 16 },
        { left: 0.44, bottom: 0.3, size: 12 },
        { left: 0.3, top: 0.11, size: 11 },
      ],
      dotAlpha: 0.38,
    },
    /** 上浮光粒子：x 限制在左侧 60%（卡片区不撒点） */
    particles: { count: 64, depth: 8, maxX: 0.6, minY: 0.52, rise: [12, 22], drift: 22, r: [1, 2.8] },
  };

  const backdropRef = ref<HTMLElement>();
  const canvasRef = ref<HTMLCanvasElement>();

  let ctx: CanvasRenderingContext2D | null = null;
  let size = { w: 0, h: 0 };
  let palette: Palette | null = null;
  let dotSprite: HTMLCanvasElement | null = null;
  let particles: Particle[] = [];
  let pulses: Pulse[] = [];
  let rafId = 0;
  let lastFrame = 0;
  let lastDt = 0.016;
  const mouse = { cx: 0, cy: 0, tx: 0, ty: 0 };
  let reduced = false;
  let cleanups: Array<() => void> = [];

  const rgba = (rgb: Rgb, alpha: number) => `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
  const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
  const tone = (p: Palette, n: 5 | 6) => (n === 5 ? p.tone5 : p.tone6);

  /** 从 CSS 变量读取主色调色板：多租户主题/亮暗切换后重读即自动跟随 */
  const readPalette = (): Palette => {
    const s = getComputedStyle(document.documentElement);
    const readTone = (name: string): Rgb => {
      const parts = (s.getPropertyValue(name) || '')
        .trim()
        .split(',')
        .map((v) => Number(v.trim()));
      return Number.isFinite(parts[0]) ? [parts[0], parts[1], parts[2]] : [22, 93, 255];
    };
    return {
      tone5: readTone('--sp-primary-rgb-5'),
      tone6: readTone('--sp-primary-rgb-6'),
      dark: document.documentElement.getAttribute('data-theme') === 'dark',
    };
  };

  /** 暗色压暗系数（等价旧容器 opacity 契约；不与任何动画冲突） */
  const dimOf = (p: Palette) =>
    p.dark ? { glow: 0.5, network: 0.5, decor: 0.55, particle: 0.6 } : { glow: 1, network: 1, decor: 1, particle: 1 };

  /** 粒子辉光点预渲染成 sprite：每帧 drawImage，避免逐粒子建径向渐变 */
  const buildDotSprite = (p: Palette) => {
    const sprite = document.createElement('canvas');
    sprite.width = 32;
    sprite.height = 32;
    const sctx = sprite.getContext('2d');
    if (!sctx) return;
    const grad = sctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, rgba(p.tone5, 0.9));
    grad.addColorStop(0.28, rgba(p.tone5, 0.5));
    grad.addColorStop(1, rgba(p.tone5, 0));
    sctx.fillStyle = grad;
    sctx.beginPath();
    sctx.arc(16, 16, 16, 0, Math.PI * 2);
    sctx.fill();
    dotSprite = sprite;
  };

  const spawnParticle = (p: Particle, distribute: boolean) => {
    const pc = SCENE.particles;
    p.fx = Math.random() * pc.maxX;
    p.startY = size.h * (pc.minY + Math.random() * (1 - pc.minY)) + (Math.random() < 0.3 ? 40 : 0);
    p.y = distribute ? p.startY - Math.random() * p.startY * 0.9 : p.startY;
    p.r = pc.r[0] + Math.random() * (pc.r[1] - pc.r[0]);
    p.vy = pc.rise[0] + Math.random() * (pc.rise[1] - pc.rise[0]);
    p.driftFreq = 0.5 + Math.random() * 0.8;
    p.driftPhase = Math.random() * Math.PI * 2;
    p.twFreq = 0.6 + Math.random() * 0.9;
    p.twPhase = Math.random() * Math.PI * 2;
  };

  /** CSS 定位等价换算：left/top（或 bottom）分数 + 像素尺寸 → 视口中心点 */
  const shapeCenter = (cfg: { left: number; top?: number; bottom?: number; size: number }, w: number, h: number) => ({
    x: cfg.left * w + cfg.size / 2,
    y: cfg.top != null ? cfg.top * h + cfg.size / 2 : h - (cfg.bottom ?? 0) * h - cfg.size / 2,
  });

  const roundRectPath = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
    c.beginPath();
    if (typeof c.roundRect === 'function') {
      c.roundRect(x, y, w, h, r);
    } else {
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    }
  };

  const draw = (t: number) => {
    const c = ctx;
    const p = palette;
    if (!c || !p) return;
    const { w, h } = size;
    const dim = dimOf(p);
    const mx = reduced ? 0 : mouse.cx;
    const my = reduced ? 0 : mouse.cy;
    c.clearRect(0, 0, w, h);

    /* 光晕：呼吸平移（等价旧 glow-breathe） */
    SCENE.glows.forEach((g, i) => {
      const bre = reduced ? 0 : Math.sin((t * Math.PI * 2) / 11 + i * 1.7);
      const cx = g.cx * w + mx * g.depth + 26 * bre;
      const cy = g.cy * h + my * g.depth - 20 * bre;
      const grad = c.createRadialGradient(cx, cy, 0, cx, cy, g.r);
      grad.addColorStop(0, rgba(tone(p, g.tone), g.alpha * dim.glow * (0.8 + 0.2 * bre)));
      grad.addColorStop(0.68, rgba(tone(p, g.tone), 0));
      c.fillStyle = grad;
      c.beginPath();
      c.arc(cx, cy, g.r, 0, Math.PI * 2);
      c.fill();
    });

    if (w < 1000) {
      /* 窄屏：只保留光晕，收掉左侧权重场景（等价旧 1000px 媒体查询） */
      return;
    }

    /* 节点网络：连线呼吸 + 节点浮动（等价旧 net-breathe / node-float） */
    const nb = SCENE.network;
    const bh = nb.height * h;
    const bw = bh * nb.aspect;
    const bx = nb.left * w + mx * nb.depth;
    const by = (h - bh) / 2 + my * nb.depth;
    const linkBreath = reduced ? 1 : 0.55 + 0.45 * (Math.sin((t * Math.PI * 2) / 8) * 0.5 + 0.5);
    const nodePos = nb.nodes.map((n, i) => {
      const wob = reduced ? 0 : 1;
      const freq = [7, 8.5, 9.5][i % 3];
      return [
        bx + n[0] * bw + wob * Math.sin((t * Math.PI * 2) / freq - i * 0.9) * 5,
        by + n[1] * bh + wob * Math.cos((t * Math.PI * 2) / freq - i * 0.9) * 6,
      ] as [number, number];
    });
    c.strokeStyle = rgba(p.tone6, nb.linkAlpha * dim.network * linkBreath);
    c.lineWidth = 1;
    nb.links.forEach(([a, b]) => {
      c.beginPath();
      c.moveTo(nodePos[a][0], nodePos[a][1]);
      c.lineTo(nodePos[b][0], nodePos[b][1]);
      c.stroke();
    });
    /* 数据脉冲：沿链路流动的光点（任务/API 调用流转的隐喻） */
    if (!reduced && pulses.length < SCENE.pulses.concurrent && Math.random() < 0.02) {
      pulses.push({
        link: Math.floor(Math.random() * nb.links.length),
        t: 0,
        dur: SCENE.pulses.minDur + Math.random() * (SCENE.pulses.maxDur - SCENE.pulses.minDur),
      });
    }
    pulses = pulses.filter((pulse) => pulse.t < 1);
    pulses.forEach((pulse) => {
      const [a, b] = nb.links[pulse.link];
      const x = nodePos[a][0] + (nodePos[b][0] - nodePos[a][0]) * pulse.t;
      const y = nodePos[a][1] + (nodePos[b][1] - nodePos[a][1]) * pulse.t;
      c.fillStyle = rgba(p.tone5, SCENE.pulses.alpha * dim.network * Math.sin(Math.PI * pulse.t));
      c.beginPath();
      c.arc(x, y, SCENE.pulses.r, 0, Math.PI * 2);
      c.fill();
    });
    nb.nodes.forEach((_, i) => {
      c.fillStyle = rgba(p.tone6, nb.nodeAlpha * dim.network);
      c.beginPath();
      c.arc(nodePos[i][0], nodePos[i][1], nb.nodeR[i], 0, Math.PI * 2);
      c.fill();
    });

    /* 漂浮几何：上下漂浮（等价旧 shape-float） */
    const s = SCENE.shapes;
    const depthY = my * s.depth;
    const depthX = mx * s.depth;
    const floatY = (i: number) => (reduced ? 0 : Math.sin((t * Math.PI * 2) / 9 + i * 1.3) * 8) + depthY;
    c.lineWidth = 1.5;
    c.strokeStyle = rgba(p.tone6, s.ring.alpha * dim.decor);
    c.beginPath();
    c.arc(depthX + s.ring.left * w + s.ring.size / 2, shapeCenter(s.ring, w, h).y + floatY(0), s.ring.size / 2, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = rgba(p.tone6, s.ringSm.alpha * dim.decor);
    c.beginPath();
    c.arc(depthX + s.ringSm.left * w + s.ringSm.size / 2, shapeCenter(s.ringSm, w, h).y + floatY(1), s.ringSm.size / 2, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = rgba(p.tone5, s.square.alpha * dim.decor);
    roundRectPath(
      c,
      depthX + s.square.left * w,
      shapeCenter(s.square, w, h).y - s.square.size / 2 + floatY(2),
      s.square.size,
      s.square.size,
      s.square.radius,
    );
    c.fill();
    c.save();
    c.translate(depthX + s.diamond.left * w + s.diamond.size / 2, shapeCenter(s.diamond, w, h).y + floatY(3));
    c.rotate(s.diamond.rotate);
    c.fillStyle = rgba(p.tone6, s.diamond.alpha * dim.decor);
    roundRectPath(c, -s.diamond.size / 2, -s.diamond.size / 2, s.diamond.size, s.diamond.size, s.diamond.radius);
    c.fill();
    c.restore();
    s.dots.forEach((d, i) => {
      c.fillStyle = rgba(p.tone6, s.dotAlpha * dim.decor);
      c.beginPath();
      c.arc(depthX + d.left * w + d.size / 2, shapeCenter(d, w, h).y + floatY(4 + i), d.size / 2, 0, Math.PI * 2);
      c.fill();
    });

    /* 光粒子：上浮 + 水平漂移 + 明暗闪烁（等价旧 particle-rise / particle-twinkle） */
    const pc = SCENE.particles;
    const sprite = dotSprite;
    if (!sprite) return;
    particles.forEach((pt) => {
      if (!reduced) {
        pt.y -= pt.vy * lastDt;
      }
      const travel = pt.startY + 240;
      const prog = clamp01((pt.startY - pt.y) / travel);
      if (prog >= 1) {
        spawnParticle(pt, false);
        return;
      }
      const x = pt.fx * w + (reduced ? 0 : Math.sin(t * pt.driftFreq * Math.PI * 2 + pt.driftPhase) * pc.drift) + mx * pc.depth;
      const fadeIn = prog < 0.12 ? prog / 0.12 : 1;
      const fadeOut = prog > 0.7 ? (1 - prog) / 0.3 : 1;
      const twinkle = reduced ? 1 : 0.55 + 0.45 * Math.sin(t * pt.twFreq * Math.PI * 2 + pt.twPhase);
      /* sprite 核心半径约 4.5px（0.9 alpha 段），k 使核心=粒子半径，光晕自然收细 */
      const k = pt.r / 4.5;
      c.globalAlpha = clamp01(0.75 * fadeIn * fadeOut * twinkle * dim.particle);
      c.drawImage(sprite, x - 16 * k, pt.y - 16 * k + my * pc.depth, 32 * k, 32 * k);
    });
    c.globalAlpha = 1;
  };

  const loop = (now: number) => {
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    lastDt = dt;
    mouse.cx += (mouse.tx - mouse.cx) * SCENE.parallaxEase;
    mouse.cy += (mouse.ty - mouse.cy) * SCENE.parallaxEase;
    draw(now / 1000);
    rafId = requestAnimationFrame(loop);
  };

  const resizeCanvas = () => {
    const canvas = canvasRef.value;
    const host = backdropRef.value?.parentElement;
    if (!canvas || !host) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    size = { w: host.clientWidth, h: host.clientHeight };
    canvas.width = Math.round(size.w * dpr);
    canvas.height = Math.round(size.h * dpr);
    ctx = canvas.getContext('2d');
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduced) draw(0);
  };

  const refreshPalette = () => {
    palette = readPalette();
    buildDotSprite(palette);
    if (reduced) draw(0);
  };

  onMounted(() => {
    const root = backdropRef.value;
    const host = root?.parentElement;
    const canvas = canvasRef.value;
    if (!root || !host || !canvas) return;
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    refreshPalette();
    resizeCanvas();
    particles = Array.from({ length: SCENE.particles.count }, () => {
      const p = {} as Particle;
      spawnParticle(p, true);
      return p;
    });

    /* 主题/租户品牌色切换跟随：data-theme 翻转即时重读 + 1s 签名轮询兜底
       （多租户主题通常只改变量值不翻属性，轮询负责这类变化） */
    const observer = new MutationObserver(refreshPalette);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    cleanups.push(() => observer.disconnect());
    let signature = `${palette?.tone5.join(',')},${palette?.tone6.join(',')}`;
    const timer = window.setInterval(() => {
      const p = readPalette();
      const next = `${p.tone5.join(',')},${p.tone6.join(',')}`;
      if (next !== signature) {
        signature = next;
        refreshPalette();
      }
    }, 1000);
    cleanups.push(() => window.clearInterval(timer));

    const resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(host);
    cleanups.push(() => resizeObserver.disconnect());

    if (reduced) {
      /* 减弱动态效果：只画静态一帧，不进动画循环、不挂视差 */
      draw(0);
      return;
    }
    /* 视差监听挂在宿主容器：根 pointer-events:none 不接事件，鼠标掠过表单时视差须持续 */
    const onMouseMove = (event: MouseEvent) => {
      const rect = host.getBoundingClientRect();
      mouse.tx = (event.clientX - rect.left) / rect.width - 0.5;
      mouse.ty = (event.clientY - rect.top) / rect.height - 0.5;
    };
    const onMouseLeave = () => {
      mouse.tx = 0;
      mouse.ty = 0;
    };
    host.addEventListener('mousemove', onMouseMove);
    host.addEventListener('mouseleave', onMouseLeave);
    cleanups.push(() => {
      host.removeEventListener('mousemove', onMouseMove);
      host.removeEventListener('mouseleave', onMouseLeave);
    });

    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!rafId) {
        lastFrame = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    cleanups.push(() => document.removeEventListener('visibilitychange', onVisibility));

    lastFrame = performance.now();
    rafId = requestAnimationFrame(loop);
  });

  onBeforeUnmount(() => {
    if (rafId) cancelAnimationFrame(rafId);
    cleanups.forEach((fn) => fn());
    cleanups = [];
  });
</script>

<style lang="less" scoped>
  /* 背景根：铺满宿主容器（父元素须 position:relative），承载底色渐变（亮暗两态）。
     ⚠️ 主色带透明度一律写 rgba(var(--sp-primary-rgb-N), N%)，勿写 rgb(var(...) / N%)
     （逗号三元组 + 斜杠 alpha 是非法 CSS，整条声明被浏览器静默丢弃）。 */
  .login-backdrop {
    position: absolute;
    inset: 0;
    z-index: 0;
    overflow: hidden;
    pointer-events: none;

    /* 明亮清爽底色：左上品牌蓝洗 → 中部近白 → 右下极淡蓝（原型同构的三角明暗关系）。 */
    background-color: rgb(var(--sp-primary-rgb-1));
    background-image: linear-gradient(115deg, rgba(var(--sp-primary-rgb-2), 62%) 0%, #ffffff 46%, rgba(255, 255, 255, 0.55) 100%);
  }

  /* 细网格纹理：CSS 直绘（令牌直连随主题即时切换），全幅铺满。 */
  .bg-grid {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background-image:
      linear-gradient(rgba(var(--sp-primary-rgb-6), 8%) 1px, transparent 1px),
      linear-gradient(90deg, rgba(var(--sp-primary-rgb-6), 8%) 1px, transparent 1px);
    background-size: 64px 64px;
  }

  .backdrop-canvas {
    position: absolute;
    inset: 0;
    /* canvas 是 replaced 元素：inset:0 不会拉伸它，必须显式给 CSS 尺寸，
       否则按属性尺寸（=宿主×DPR）整幅放大贴出（元素 2 倍大 + 2 倍位移）。 */
    width: 100%;
    height: 100%;
    display: block;
  }

  /* 噪点质感层：消除色带与塑料感。 */
  .login-noise {
    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
    opacity: 0.025;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='260' height='260'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2'/%3E%3C/filter%3E%3Crect width='260' height='260' filter='url(%23n)'/%3E%3C/svg%3E");
  }

  [data-theme='dark'] .login-backdrop {
    background-color: #10284f;
    background-image: linear-gradient(160deg, #0d2347 0%, #0a1d3c 55%, #081a35 100%);
  }

  [data-theme='dark'] .login-backdrop .bg-grid {
    background-image:
      linear-gradient(rgba(var(--sp-primary-rgb-6), 13%) 1px, transparent 1px),
      linear-gradient(90deg, rgba(var(--sp-primary-rgb-6), 13%) 1px, transparent 1px);
  }

  [data-theme='dark'] .login-noise {
    opacity: 0.02;
  }
</style>
