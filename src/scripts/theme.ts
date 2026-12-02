const STORAGE_KEY = 'theme';
const root = document.documentElement;
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');

type Theme = 'light' | 'dark';

const currentTheme = (): Theme => (root.dataset.theme === 'dark' ? 'dark' : 'light');

function syncTheme(theme: Theme = currentTheme()) {
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((button) => {
    const dark = theme === 'dark';
    button.setAttribute('aria-pressed', String(dark));
    button.setAttribute('aria-label', dark ? '切换到日间模式' : '切换到夜间模式');
    button.title = dark ? '切换到日间模式' : '切换到夜间模式';
  });

  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = theme === 'dark' ? '#0b0f0e' : '#f7f6f1';
}

function applyTheme(theme: Theme, persist = true) {
  root.dataset.theme = theme;

  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Storage may be unavailable; the theme still applies for this page.
    }
  }

  syncTheme(theme);
  document.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
}

function initTheme() {
  syncTheme();

  document.addEventListener('click', (event) => {
    const target = (event.target as Element | null)?.closest<HTMLButtonElement>('[data-theme-toggle]');
    if (!target) return;
    applyTheme(currentTheme() === 'dark' ? 'light' : 'dark');
  });

  document.addEventListener('astro:page-load', () => syncTheme());

  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    if (event.newValue === 'light' || event.newValue === 'dark') {
      applyTheme(event.newValue, false);
    }
  });

  prefersDark.addEventListener('change', (event) => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch {
      // Ignore storage access errors.
    }
    if (!stored) applyTheme(event.matches ? 'dark' : 'light', false);
  });
}

initTheme();
