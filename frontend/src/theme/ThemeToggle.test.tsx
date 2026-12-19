/**
 * Tests for the theme switch: switching and remembering, restoring a saved choice, following the system setting,
 * and surviving browsers where localStorage is blocked.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { THEME_STORAGE_KEY } from './constants';
import { ThemeToggle } from './ThemeToggle';

/** Renders the switch and returns the button; `name` is what a click will do. */
function renderToggle(name: RegExp) {
  render(<ThemeToggle />);
  return screen.getByRole('button', { name });
}

afterEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
  vi.restoreAllMocks();
  // jsdom has no matchMedia; tests that need it add one and must not leak it.
  delete (window as { matchMedia?: unknown }).matchMedia;
});

describe('ThemeToggle', () => {
  // Proves the switch changes the page attribute the CSS uses, and remembers the choice.
  it('switches to dark, saves it and marks the page', () => {
    const button = renderToggle(/switch to dark/i);
    fireEvent.click(button);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(button).toHaveAccessibleName('Switch to light theme');
  });

  // Proves a returning visitor gets the theme back the way they left it.
  it('restores a saved choice', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    renderToggle(/switch to light/i);
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  // Proves the system setting wins while the visitor hasn't chosen.
  it('follows the system setting when nothing is saved', () => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }) as unknown as typeof window.matchMedia;
    renderToggle(/switch to light/i);
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  // Proves private-browsing modes that block storage still get a working switch.
  it('keeps working when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const button = renderToggle(/switch to dark/i);
    fireEvent.click(button);
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
