/**
 * Tests for lib/space-sim.ts: the black hole's placement, spawning, collisions, lasers and swallowing.
 * A seeded random source makes every run identical.
 */
import { describe, expect, it } from 'vitest';
import { createWorld, maxAsteroids, smashAsteroid, spawnAsteroid, stepWorld, touching, type Asteroid, type World } from './space-sim';

/** Small deterministic pseudo-random generator, so the tests never flake. */
function seeded(seed = 42) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** A world where nothing spawns on its own, so a test controls every body. */
function quietWorld(): World {
  const world = createWorld(1200, 800);
  world.spawnTimer = 999;
  world.shipTimer = 999;
  return world;
}

function asteroidAt(world: World, x: number, y: number, r: number): Asteroid {
  const asteroid: Asteroid = { id: world.nextId++, x, y, vx: 0, vy: 0, r, angle: 0, spin: 0, shape: Array(9).fill(1), swallow: 0, dead: false };
  world.asteroids.push(asteroid);
  return asteroid;
}

describe('createWorld', () => {
  // Proves the black hole sits where the CSS draws the orbit rings.
  it('places the black hole at 70% across on wide screens and low centre on narrow ones', () => {
    expect(createWorld(1200, 800).hole).toMatchObject({ x: 840, y: 400 });
    expect(createWorld(400, 800).hole).toMatchObject({ x: 200, y: 592 });
  });
});

describe('stepWorld', () => {
  // Proves asteroids keep arriving, but never more than the limit.
  it('spawns asteroids up to the limit', () => {
    const world = createWorld(1200, 800);
    const rand = seeded();
    for (let i = 0; i < 200; i++) stepWorld(world, 0.05, rand);
    expect(world.asteroids.length).toBeGreaterThan(0);
    expect(world.asteroids.length).toBeLessThanOrEqual(maxAsteroids(world) + 4); // + fragments from smashes
  });

  // Proves two touching asteroids smash: the originals are gone, smaller pieces and sparks appear.
  it('smashes asteroids that touch', () => {
    const world = quietWorld();
    const a = asteroidAt(world, 200, 200, 14);
    const b = asteroidAt(world, 215, 200, 14);
    stepWorld(world, 1 / 60, seeded());
    const ids = world.asteroids.map((x) => x.id);
    expect(ids).not.toContain(a.id);
    expect(ids).not.toContain(b.id);
    expect(world.asteroids.every((x) => x.r < 14)).toBe(true);
    expect(world.particles.length).toBeGreaterThan(0);
  });

  // Proves anything that crosses the event horizon spirals in and disappears.
  it('swallows an asteroid that reaches the black hole', () => {
    const world = quietWorld();
    const { hole } = world;
    const victim = asteroidAt(world, hole.x + hole.r, hole.y, 6);
    const rand = seeded();
    for (let i = 0; i < 90; i++) stepWorld(world, 1 / 60, rand);
    expect(world.asteroids.find((x) => x.id === victim.id)).toBeUndefined();
  });

  // Proves a ship fires at an asteroid ahead of it and breaks it.
  it('lets a ship shoot an asteroid in front of it', () => {
    const world = quietWorld();
    const target = asteroidAt(world, 300, 100, 16);
    world.ships.push({ id: world.nextId++, x: 100, y: 100, vx: 120, vy: 0, cooldown: 0, swallow: 0, dead: false });
    stepWorld(world, 1 / 60, seeded());
    expect(world.lasers).toHaveLength(1);
    expect(world.asteroids.find((x) => x.id === target.id)).toBeUndefined();
  });
});

describe('smashAsteroid', () => {
  // Proves small asteroids turn to dust instead of splitting forever.
  it('splits big asteroids into two and turns small ones to dust', () => {
    const world = quietWorld();
    smashAsteroid(world, asteroidAt(world, 100, 100, 20), seeded());
    expect(world.asteroids.filter((x) => !x.dead)).toHaveLength(2);

    const small = quietWorld();
    smashAsteroid(small, asteroidAt(small, 100, 100, 8), seeded());
    expect(small.asteroids.filter((x) => !x.dead)).toHaveLength(0);
  });
});

describe('spawnAsteroid and touching', () => {
  it('spawns an asteroid with a lumpy 9-point outline', () => {
    const asteroid = spawnAsteroid(quietWorld(), seeded());
    expect(asteroid.shape).toHaveLength(9);
    expect(asteroid.r).toBeGreaterThanOrEqual(6);
  });

  it('counts overlap, not near misses', () => {
    expect(touching(0, 0, 10, 15, 0, 10)).toBe(true);
    expect(touching(0, 0, 10, 19, 0, 10)).toBe(false);
  });
});
