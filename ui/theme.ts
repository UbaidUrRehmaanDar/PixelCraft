export type StudioTheme = 'light' | 'dark';

const THEME_KEY = 'pixelcraft.theme';

export function getStoredTheme(): StudioTheme {
  try {
    return window.localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function applyTheme(theme: StudioTheme): void {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b1424' : '#f7f9fe');
}

export function storeTheme(theme: StudioTheme): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* storage may be blocked; the theme still applies for this session */
  }
}
