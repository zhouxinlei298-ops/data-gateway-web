import { onBeforeUnmount, watch } from 'vue';
import { useAppStore } from '@/store';

const DARK_QUERY = '(prefers-color-scheme: dark)';

export function useSystemTheme(): void {
  const appStore = useAppStore();
  const media = window.matchMedia(DARK_QUERY);
  const legacyMedia = media as MediaQueryList & {
    addListener?: (listener: (event: MediaQueryListEvent) => void) => void;
    removeListener?: (listener: (event: MediaQueryListEvent) => void) => void;
  };

  const applyThemeMode = () => {
    if (appStore.themeMode === 'system') {
      appStore.toggleTheme(media.matches);
      return;
    }
    appStore.toggleTheme(appStore.themeMode === 'dark');
  };

  const handleSystemThemeChange = () => {
    if (appStore.themeMode === 'system') appStore.toggleTheme(media.matches);
  };

  applyThemeMode();
  if (typeof media.addEventListener === 'function') {
    media.addEventListener('change', handleSystemThemeChange);
  } else {
    legacyMedia.addListener?.(handleSystemThemeChange);
  }

  watch(
    () => appStore.themeMode,
    () => applyThemeMode(),
  );

  onBeforeUnmount(() => {
    if (typeof media.removeEventListener === 'function') {
      media.removeEventListener('change', handleSystemThemeChange);
    } else {
      legacyMedia.removeListener?.(handleSystemThemeChange);
    }
  });
}
