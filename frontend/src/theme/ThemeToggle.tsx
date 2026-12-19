'use client';

/**
 * theme/ThemeToggle.tsx
 * The header switch between the light and dark theme.
 * - The choice lives in a tiny store backed by localStorage, read with useSyncExternalStore, so it is remembered
 *   between visits, stays in sync across browser tabs and never causes a hydration mismatch. With no saved
 *   choice the system setting (prefers-color-scheme) is followed, and a change to it is picked up live.
 * - It writes data-theme="light" | "dark" onto <html>; globals.css swaps the palette on that. The boot script in
 *   app/layout.tsx sets the same attribute before the first paint, so the page never flashes.
 * Used by: components/SiteHeader.
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { THEME_STORAGE_KEY } from './constants';
import styles from './ThemeToggle.module.css';

export type Theme = 'light' | 'dark';

const DARK_QUERY = '(prefers-color-scheme: dark)';

/** The saved choice, or null when the visitor hasn't picked one. localStorage can throw (private mode). */
function readStored(): Theme | null {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

/** What the operating system asks for. jsdom (tests) has no matchMedia, so that counts as light. */
function systemTheme(): Theme {
  return typeof window.matchMedia === 'function' && window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
}

/** A minimal external store: React subscribes to it and reads snapshots with useSyncExternalStore. */
type ThemeStore = {
  subscribe: (onChange: () => void) => () => void;
  getSnapshot: () => Theme;
  set: (theme: Theme) => void;
};

/**
 * Creates the store. The choice is kept in memory too, so the switch still works for the current visit when
 * localStorage is unavailable; storage only adds "remember it next time".
 */
function createThemeStore(): ThemeStore {
  let chosen: Theme | null | undefined; // undefined = not read from storage yet
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());

  return {
    subscribe(onChange) {
      listeners.add(onChange);
      // Another tab changed the choice: follow it, so tabs agree.
      const onStorage = (event: StorageEvent) => {
        if (event.key !== THEME_STORAGE_KEY) return;
        chosen = readStored();
        notify();
      };
      // The system setting changed (e.g. the OS switched to dark at sunset): matters while nothing is chosen.
      const media = typeof window.matchMedia === 'function' ? window.matchMedia(DARK_QUERY) : null;
      window.addEventListener('storage', onStorage);
      media?.addEventListener('change', notify);
      return () => {
        listeners.delete(onChange);
        window.removeEventListener('storage', onStorage);
        media?.removeEventListener('change', notify);
      };
    },
    getSnapshot() {
      if (chosen === undefined) chosen = readStored();
      return chosen ?? systemTheme();
    },
    set(theme) {
      chosen = theme;
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, theme);
      } catch {
        // Storage blocked: the in-memory value above still works for this visit.
      }
      notify();
    },
  };
}

/** On the server nobody has chosen anything: render light; the browser catches up right after. */
const getServerSnapshot = (): Theme => 'light';

export function ThemeToggle() {
  // One store per switch, created once (useState's initializer runs a single time).
  const [store] = useState(createThemeStore);
  const theme = useSyncExternalStore(store.subscribe, store.getSnapshot, getServerSnapshot);
  const next: Theme = theme === 'dark' ? 'light' : 'dark';

  // Mirror the theme onto <html data-theme>, which the CSS in globals.css reacts to.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    // The visible text names the current theme; the accessible name says what a click does.
    <button type="button" className={styles.switch} onClick={() => store.set(next)} aria-label={`Switch to ${next} theme`}>
      <span className={styles.dot} aria-hidden="true" />
      <span aria-hidden="true">{theme === 'dark' ? 'Dark' : 'Light'}</span>
    </button>
  );
}
