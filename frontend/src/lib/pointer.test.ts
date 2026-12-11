/**
 * Tests for lib/pointer.ts.
 */
import { describe, expect, it } from 'vitest';
import { pointerRatio } from './pointer';

const box = { left: 100, top: 50, width: 200, height: 100 };

describe('pointerRatio', () => {
  // Proves the centre of the element is 0.5, 0.5 and corners are 0 and 1.
  it('maps the pointer to 0..1 inside the box', () => {
    expect(pointerRatio(200, 100, box)).toEqual({ x: 0.5, y: 0.5 });
    expect(pointerRatio(100, 50, box)).toEqual({ x: 0, y: 0 });
    expect(pointerRatio(300, 150, box)).toEqual({ x: 1, y: 1 });
  });

  // Proves a pointer just outside the element (fast mouse moves) can't push effects past the edge.
  it('clamps outside positions to the edges', () => {
    expect(pointerRatio(0, 999, box)).toEqual({ x: 0, y: 1 });
  });

  // Proves an element with no size (hidden, or in a test browser) doesn't divide by zero.
  it('returns null for an empty box', () => {
    expect(pointerRatio(10, 10, { left: 0, top: 0, width: 0, height: 0 })).toBeNull();
  });
});
