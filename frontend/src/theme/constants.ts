/**
 * theme/constants.ts
 * Values shared by the theme switch that runs in the browser (ThemeToggle) and the tiny script the server puts
 * in the page <head> (app/layout.tsx). A plain module (no 'use client'), so server code can import the strings.
 */

/** localStorage key that remembers the visitor's choice: "light" or "dark". Absent = follow the system. */
export const THEME_STORAGE_KEY = 'theme';

/**
 * Runs before the page is painted: applies the saved theme, or the system setting when nothing is saved, so a
 * dark-theme visitor never sees the light page flash first. Wrapped in try/catch because localStorage throws in
 * some private-browsing modes.
 */
export const THEME_BOOT_SCRIPT = `try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}`;
