/**
 * Tests for app/lab/space-draw.ts: the parts with logic in them (chip name cycling, ring scaling, stars).
 * The drawing itself needs a real canvas, so it isn't tested here.
 */
import { describe, expect, it } from 'vitest';
import { createWorld } from '@/lib/space-sim';
import { CYCLE_SECONDS, FLIP_SECONDS, RINGS, chipState, makeStars, ringScale } from './space-draw';

const ring = RINGS[0]!;

describe('chipState', () => {
  // Proves every slot starts on its own skill, readable (not mid-flip).
  it('starts each slot on its own skill, flat', () => {
    for (let slot = 0; slot < ring.slots; slot++) {
      expect(chipState(ring, slot, 0)).toEqual({ label: ring.skills[slot], squash: 1 });
    }
  });

  // Proves the names move on by one every cycle, so a ring shows all its skills over time.
  it('moves every slot on by one name each cycle', () => {
    expect(chipState(ring, 0, CYCLE_SECONDS).label).toBe(ring.skills[1]);
    expect(chipState(ring, 0, CYCLE_SECONDS * 2).label).toBe(ring.skills[2]);
    expect(chipState(ring, 0, CYCLE_SECONDS * ring.skills.length).label).toBe(ring.skills[0]);
  });

  // Proves the chip is edge-on exactly when the name changes, so the swap is never seen.
  it('is squashed flat at the moment the name changes', () => {
    const swapAt = CYCLE_SECONDS - FLIP_SECONDS + FLIP_SECONDS / 2;
    expect(chipState(ring, 0, swapAt).squash).toBeCloseTo(0, 5);
    expect(chipState(ring, 0, swapAt - 0.01).label).toBe(ring.skills[0]);
    expect(chipState(ring, 0, swapAt + 0.01).label).toBe(ring.skills[1]);
  });
});

describe('ringScale and makeStars', () => {
  it('shrinks the rings on small screens and never enlarges them', () => {
    expect(ringScale(createWorld(1600, 900))).toBe(1);
    expect(ringScale(createWorld(390, 800))).toBeLessThan(0.8);
  });

  it('makes more stars for a bigger canvas, all inside it', () => {
    const rand = () => 0.5;
    const small = makeStars(300, 300, rand);
    const big = makeStars(1200, 800, rand);
    expect(big.length).toBeGreaterThan(small.length);
    expect(big.every((star) => star.x <= 1200 && star.y <= 800)).toBe(true);
  });
});
