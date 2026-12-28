import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue';

/** 舞台固定换拍只发生在宽屏、精确指针且未开启减少动效的环境；其余环境按纵向序列平铺。 */
const PIN_QUERY = '(min-width: 768px) and (pointer: fine)';
const MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export function stagePinnable(): boolean {
  return window.matchMedia(PIN_QUERY).matches && !window.matchMedia(MOTION_QUERY).matches;
}

/**
 * 跟随原生滚动给出 0–1 的进度，只读不写布局，供「固定舞台换拍」使用。
 * 进度每帧至多计算一次；环境不再满足固定条件时回到 0。
 */
export function useScrollProgress(track: Ref<HTMLElement | null>, distance: () => number) {
  const progress = ref(0);
  const pinnable = ref(stagePinnable());
  let frame = 0;

  const measure = () => {
    frame = 0;
    if (!pinnable.value) {
      progress.value = 0;
      return;
    }
    const el = track.value;
    if (!el) return;
    const travelled = -el.getBoundingClientRect().top;
    const total = distance();
    progress.value = total > 0 ? Math.min(1, Math.max(0, travelled / total)) : 0;
  };

  const request = () => {
    if (!frame) frame = window.requestAnimationFrame(measure);
  };

  const onPreference = () => {
    pinnable.value = stagePinnable();
    request();
  };

  onMounted(() => {
    pinnable.value = stagePinnable();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    window.addEventListener('pageshow', request);
    window.matchMedia(PIN_QUERY).addEventListener('change', onPreference);
    window.matchMedia(MOTION_QUERY).addEventListener('change', onPreference);
    request();
  });

  onBeforeUnmount(() => {
    window.cancelAnimationFrame(frame);
    window.removeEventListener('scroll', request);
    window.removeEventListener('resize', request);
    window.removeEventListener('pageshow', request);
    window.matchMedia(PIN_QUERY).removeEventListener('change', onPreference);
    window.matchMedia(MOTION_QUERY).removeEventListener('change', onPreference);
  });

  return { progress, pinnable };
}

/** 把 0–1 的进度切成 n 拍，返回当前拍的下标。 */
export function beatOf(progress: number, beats: number): number {
  if (beats <= 1) return 0;
  return Math.min(beats - 1, Math.floor(Math.min(0.999, Math.max(0, progress)) * beats));
}
