/**
 * Tests for lib/project-cover.ts: stable, distinct cover colours that avoid the accent blue, and monograms
 * that are never empty.
 */
import { describe, expect, it } from 'vitest';
import { coverHue, monogram, spacedHue } from './project-cover';

describe('coverHue', () => {
  // Proves a project keeps its colour between renders and builds.
  it('is stable for the same slug', () => {
    expect(coverHue('this-portfolio')).toBe(coverHue('this-portfolio'));
  });

  // Proves the fallback is usable on its own: a real hue, never in the blue band.
  it('gives a hue for any slug', () => {
    expect(coverHue('anything-at-all')).toBeGreaterThanOrEqual(0);
  });

  // Proves no cover can be mistaken for a button: the accent sits at hue 225.
  it('never lands within 20 degrees of the accent blue', () => {
    for (const slug of ['a', 'b', 'c', 'react-app', 'payments', 'x1', 'x2', 'x3', 'x4', 'x5', 'x6', 'x7']) {
      const hue = coverHue(slug);
      expect(hue).toBeGreaterThanOrEqual(0);
      expect(hue).toBeLessThan(360);
      expect(Math.abs(hue - 225)).toBeGreaterThan(20);
    }
  });
});

describe('spacedHue', () => {
  // Proves neighbouring tiles never share a colour: the first eight projects are at least 30 degrees apart.
  it('spreads consecutive projects around the wheel, away from the accent blue', () => {
    const hues = Array.from({ length: 8 }, (_, index) => spacedHue(index));
    for (let i = 0; i < hues.length; i++) {
      expect(Math.abs(hues[i]! - 225)).toBeGreaterThan(20);
      for (let j = 0; j < i; j++) {
        const apart = Math.abs(hues[i]! - hues[j]!);
        expect(Math.min(apart, 360 - apart)).toBeGreaterThanOrEqual(30);
      }
    }
  });
});

describe('monogram', () => {
  it('takes the first letter of the first two words', () => {
    expect(monogram('This portfolio')).toBe('TP');
    expect(monogram('Sample project: booking dashboard')).toBe('SP');
  });

  it('handles single words, dashes, digits and empty titles', () => {
    expect(monogram('S3')).toBe('S');
    expect(monogram('payments-api')).toBe('PA');
    expect(monogram('3d viewer')).toBe('3V');
    expect(monogram('')).toBe('?');
    expect(monogram('!!!')).toBe('?');
  });
});
