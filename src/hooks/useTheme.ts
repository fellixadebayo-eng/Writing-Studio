import { useEffect, useState, useCallback } from 'react';
import { ThemeMode } from '../types';

const THEME_STORAGE_KEY = 'writing-studio.theme';

function readThemeFromDom(): ThemeMode | null {
  const root = document.documentElement;
  const body = document.body;

  const dataTheme =
    root.getAttribute('data-theme') || body?.getAttribute('data-theme');
  if (dataTheme === 'light' || dataTheme === 'dark') {
    return dataTheme;
  }
  if (root.classList.contains('light') || body?.classList.contains('light')) {
    return 'light';
  }
  if (root.classList.contains('dark') || body?.classList.contains('dark')) {
    return 'dark';
  }
  return null;
}

export function useTheme() {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'dark';
  });

  const applyTheme = useCallback((next: ThemeMode) => {
    const root = document.documentElement;
    if (next === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
      root.setAttribute('data-theme', 'dark');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
      root.setAttribute('data-theme', 'light');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme, applyTheme]);

  // Sync automatically if external shared-navbar.js mutates html/body theme classes or data-theme
  useEffect(() => {
    const observer = new MutationObserver(() => {
      const domTheme = readThemeFromDom();
      if (domTheme && domTheme !== theme) {
        setThemeState(domTheme);
      }
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
    if (document.body) {
      observer.observe(document.body, {
        attributes: true,
        attributeFilter: ['class', 'data-theme'],
      });
    }

    return () => observer.disconnect();
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return { theme, setTheme: setThemeState, toggleTheme };
}
