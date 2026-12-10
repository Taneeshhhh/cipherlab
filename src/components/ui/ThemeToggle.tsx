import { useEffect, useRef, useState } from 'react';

type Theme = 'dark' | 'light';
const storageKey = 'cipherlab-theme';
const transitionDuration = 400;
let transitionTimer: number | undefined;

function storedTheme(): Theme | undefined {
  try {
    const value = localStorage.getItem(storageKey);
    if (value === 'light' || value === 'dark') return value;
  } catch {
    // The current page can still switch themes when storage is restricted.
  }
}

function applyTheme(theme: Theme, animate = false) {
  const root = document.documentElement;
  // The temporary root class cross-fades the two palettes, then leaves the page without a global transition.
  if (animate && root.dataset.theme !== theme && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.classList.add('theme-transition');
    window.clearTimeout(transitionTimer);
    transitionTimer = window.setTimeout(() => root.classList.remove('theme-transition'), transitionDuration);
  }
  root.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#F4F8FA' : '#010001');
}

export function ThemeToggle() {
  const [selection, setSelection] = useState(storedTheme);
  const [system, setSystem] = useState<Theme>(() => matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  const applied = useRef(false);
  const theme = selection ?? system;
  const next = theme === 'dark' ? 'light' : 'dark';

  useEffect(() => {
    const preference = matchMedia('(prefers-color-scheme: light)');
    const syncPreference = () => setSystem(preference.matches ? 'light' : 'dark');
    const syncStorage = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) setSelection(storedTheme());
    };
    preference.addEventListener('change', syncPreference);
    window.addEventListener('storage', syncStorage);
    return () => {
      preference.removeEventListener('change', syncPreference);
      window.removeEventListener('storage', syncStorage);
    };
  }, []);

  useEffect(() => {
    // The first application matches the pre-paint theme, so only later changes cross-fade.
    applyTheme(theme, applied.current);
    applied.current = true;
  }, [theme]);

  function toggle() {
    setSelection(next);
    try { localStorage.setItem(storageKey, next); } catch {}
  }

  return (
    <button type="button" className="theme-toggle" aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`} onClick={toggle}>
      <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.45">
        {theme === 'dark'
          ? <path d="M20.5 15.2A8.8 8.8 0 0 1 8.8 3.5 8.8 8.8 0 1 0 20.5 15.2Z" />
          : <><circle cx="12" cy="12" r="4" /><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1m0-15.6-2.1 2.1M6.3 17.7l-2.1 2.1" /></>}
      </svg>
      <span>{theme === 'dark' ? 'Dark' : 'Light'}</span>
    </button>
  );
}
