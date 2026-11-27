import { useEffect } from 'react';
import { useUiStore } from '@/store/uiStore';

/** Aplica el tema elegido (o el del sistema) al documento. */
export function useTheme(): void {
  const theme = useUiStore((state) => state.theme);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = (): void => {
      const dark = theme === 'dark' || (theme === 'system' && media.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.documentElement.classList.toggle('ion-palette-dark', dark);
      document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', dark ? '#000000' : '#ffffff');
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);
}
