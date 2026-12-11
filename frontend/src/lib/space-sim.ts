/**
 * lib/space-sim.ts
 * The physics behind the UI Lab hero's space scene. A small simulation advanced one frame at a time:
 * - a black hole pulls everything towards it; things that cross its edge spiral in and are swallowed,
 * - asteroids orbit it on slowly decaying orbits (a little drag makes them spiral in over time),
 * - asteroids that touch smash into smaller pieces with sparks,
 * - spaceships cross the screen, shoot lasers at asteroids ahead of them, and explode if they hit one.
 * Pure data and maths with no drawing and no DOM, so it can be unit-tested; app/lab/space-draw.ts draws it.
 * The random source is passed in, so tests can make every run identical.
 * Used by: app/lab/SpaceHero.tsx.
 */

/** A random number from 0 (inclusive) to 1 (exclusive), like Math.random. */
export type Rand = () => number;

export type Hole = { x: number; y: number; r: number; pull: number };

export type Asteroid = {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  angle: number;
  spin: number;
  /** Radius multipliers for the corners of its lumpy outline. */
  shape: number[];
  /** 0 = free; above 0 = being swallowed (reaches 1 when gone). */
  swallow: number;
  dead: boolean;
};

export type Ship = { id: number; x: number; y: number; vx: number; vy: number; cooldown: number; swallow: number; dead: boolean };
export type Particle = { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; size: number; color: string };
export type Laser = { x1: number; y1: number; x2: number; y2: number; life: number };
export type Flash = { x: number; y: number; r: number; life: number; maxLife: number; color: string };

export type World = {
  width: number;
  height: number;
  hole: Hole;
  asteroids: Asteroid[];
  ships: Ship[];
  particles: Particle[];
  lasers: Laser[];
  flashes: Flash[];
  nextId: number;
  /** Seconds until the next asteroid may appear. */
  spawnTimer: number;
  /** Seconds until the next ship may appear. */
  shipTimer: number;
};

/** How long being swallowed takes, in seconds. */
export const SWALLOW_SECONDS = 0.8;
/** How long a laser beam stays visible, in seconds. */
export const LASER_SECONDS = 0.18;
/** How far ahead a ship can shoot, in pixels. */
export const LASER_RANGE = 320;
/** Speed lost per second by asteroids (makes orbits decay into the black hole). */
const DRAG = 0.06;
/** At most this many particles alive at once, so explosions never slow the page down. */
const MAX_PARTICLES = 450;

const SPARKS = ['#ffd23f', '#ff6b2c', '#fff4e4'];
const DUST = ['#8d96ab', '#b7bfd1', '#5c657d'];

/** Fewer asteroids on small screens. */
export function maxAsteroids(world: World): number {
  return world.width < 760 ? 8 : 14;
}

export function createWorld(width: number, height: number): World {
  const world: World = {
    width,
    height,
    hole: { x: 0, y: 0, r: 0, pull: 0 },
    asteroids: [],
    ships: [],
    particles: [],
    lasers: [],
    flashes: [],
    nextId: 1,
    spawnTimer: 0,
    shipTimer: 2,
  };
  placeHole(world);
  return world;
}

/**
 * Puts the black hole in the free part of the hero: 70% across and halfway down on wide screens (the copy is on
 * the left), centred and three quarters down on narrow ones (the copy is at the top). Size and gravity scale
 * with the screen.
 */
export function placeHole(world: World): void {
  const narrow = world.width < 760;
  const r = Math.min(34, Math.max(18, Math.min(world.width, world.height) * 0.045));
  world.hole = { x: world.width * (narrow ? 0.5 : 0.7), y: world.height * (narrow ? 0.74 : 0.5), r, pull: 23_000 * r };
}

/**
 * A new asteroid just outside the visible area, moving mostly sideways around the black hole (so it orbits)
 * with a little inward push (so its orbit is an ellipse that grazes the screen).
 */
export function spawnAsteroid(world: World, rand: Rand): Asteroid {
  const { hole } = world;
  const angle = rand() * Math.PI * 2;
  const distance = Math.max(world.width, world.height) * (0.42 + rand() * 0.18);
  const speed = Math.sqrt(hole.pull / distance) * (0.75 + rand() * 0.3);
  const direction = rand() < 0.5 ? 1 : -1;
  const inward = 0.12 + rand() * 0.2;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const asteroid: Asteroid = {
    id: world.nextId++,
    x: hole.x + cos * distance,
    y: hole.y + sin * distance,
    vx: (-sin * direction - cos * inward) * speed,
    vy: (cos * direction - sin * inward) * speed,
    r: 6 + rand() * 16,
    angle: rand() * Math.PI * 2,
    spin: (rand() - 0.5) * 1.6,
    shape: lumpyOutline(rand),
    swallow: 0,
    dead: false,
  };
  world.asteroids.push(asteroid);
  return asteroid;
}

/** A spaceship entering from the left or right edge, flying across. */
export function spawnShip(world: World, rand: Rand): Ship {
  const fromLeft = rand() < 0.5;
  const ship: Ship = {
    id: world.nextId++,
    x: fromLeft ? -30 : world.width + 30,
    y: world.height * (0.15 + rand() * 0.7),
    vx: (fromLeft ? 1 : -1) * (110 + rand() * 50),
    vy: (rand() - 0.5) * 30,
    cooldown: 0.6 + rand(),
    swallow: 0,
    dead: false,
  };
  world.ships.push(ship);
  return ship;
}

function lumpyOutline(rand: Rand): number[] {
  return Array.from({ length: 9 }, () => 0.72 + rand() * 0.4);
}

/** A burst of particles flying out from (x, y). */
function burst(world: World, x: number, y: number, count: number, speed: number, colors: string[], rand: Rand): void {
  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const velocity = speed * (0.3 + rand() * 0.7);
    const life = 0.4 + rand() * 0.6;
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      life,
      maxLife: life,
      size: 1 + rand() * 2.2,
      color: colors[Math.floor(rand() * colors.length)] ?? '#ffffff',
    });
  }
  if (world.particles.length > MAX_PARTICLES) world.particles.splice(0, world.particles.length - MAX_PARTICLES);
}

function flash(world: World, x: number, y: number, r: number, color: string): void {
  world.flashes.push({ x, y, r, life: 0.45, maxLife: 0.45, color });
}

/**
 * Smashes an asteroid: big ones break into two smaller, faster pieces flying apart; small ones turn to dust.
 * Either way there are sparks.
 */
export function smashAsteroid(world: World, asteroid: Asteroid, rand: Rand): void {
  if (asteroid.dead) return;
  asteroid.dead = true;
  burst(world, asteroid.x, asteroid.y, 10, 120, SPARKS, rand);
  burst(world, asteroid.x, asteroid.y, 8, 60, DUST, rand);
  flash(world, asteroid.x, asteroid.y, asteroid.r, '#ffd23f');
  if (asteroid.r <= 9) return;
  for (const side of [-1, 1]) {
    const angle = rand() * Math.PI * 2;
    const kick = 25 + rand() * 35;
    world.asteroids.push({
      id: world.nextId++,
      x: asteroid.x + Math.cos(angle) * asteroid.r * 0.4 * side,
      y: asteroid.y + Math.sin(angle) * asteroid.r * 0.4 * side,
      vx: asteroid.vx + Math.cos(angle) * kick * side,
      vy: asteroid.vy + Math.sin(angle) * kick * side,
      r: asteroid.r * 0.62,
      angle: rand() * Math.PI * 2,
      spin: (rand() - 0.5) * 3,
      shape: lumpyOutline(rand),
      swallow: 0,
      dead: false,
    });
  }
}

function explodeShip(world: World, ship: Ship, rand: Rand): void {
  if (ship.dead) return;
  ship.dead = true;
  burst(world, ship.x, ship.y, 28, 170, SPARKS, rand);
  flash(world, ship.x, ship.y, 14, '#ff6b2c');
}

/** Distance to the black hole, and the gravity pull (pixels per second squared) at that distance. */
function gravity(hole: Hole, x: number, y: number) {
  const dx = hole.x - x;
  const dy = hole.y - y;
  const distance = Math.hypot(dx, dy) || 1;
  // Never divide by less than 1.5 radii squared, so nothing is flung away at absurd speed near the centre.
  const acceleration = hole.pull / Math.max(distance * distance, (hole.r * 1.5) ** 2);
  return { distance, ax: (dx / distance) * acceleration, ay: (dy / distance) * acceleration };
}

/** Spirals a body into the black hole: circling faster, closing in, and finally gone. */
function spiralIn(hole: Hole, body: { x: number; y: number; swallow: number }, dt: number): void {
  const angle = Math.atan2(body.y - hole.y, body.x - hole.x) + dt * 5;
  const distance = Math.hypot(body.x - hole.x, body.y - hole.y) * Math.max(0, 1 - dt * 2.5);
  body.x = hole.x + Math.cos(angle) * distance;
  body.y = hole.y + Math.sin(angle) * distance;
  body.swallow = Math.min(1, body.swallow + dt / SWALLOW_SECONDS);
}

/** True when two circles overlap (slightly forgiving, so near-misses don't count). */
export function touching(ax: number, ay: number, ar: number, bx: number, by: number, br: number): boolean {
  return Math.hypot(ax - bx, ay - by) < (ar + br) * 0.9;
}

/** Advances the whole world by `dt` seconds. */
export function stepWorld(world: World, dt: number, rand: Rand): void {
  const { hole } = world;

  // New arrivals.
  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0 && world.asteroids.length < maxAsteroids(world)) {
    spawnAsteroid(world, rand);
    world.spawnTimer = 0.35;
  }
  world.shipTimer -= dt;
  if (world.shipTimer <= 0) {
    if (world.ships.length < 2) spawnShip(world, rand);
    world.shipTimer = 5 + rand() * 5;
  }

  // Asteroids: gravity, drag, spin; swallowed once inside the event horizon.
  for (const asteroid of world.asteroids) {
    if (asteroid.dead) continue;
    if (asteroid.swallow > 0) {
      spiralIn(hole, asteroid, dt);
      if (asteroid.swallow >= 1) {
        asteroid.dead = true;
        flash(world, hole.x, hole.y, hole.r * 1.2, '#7df9ff');
      }
      continue;
    }
    const pull = gravity(hole, asteroid.x, asteroid.y);
    asteroid.vx = (asteroid.vx + pull.ax * dt) * (1 - DRAG * dt);
    asteroid.vy = (asteroid.vy + pull.ay * dt) * (1 - DRAG * dt);
    asteroid.x += asteroid.vx * dt;
    asteroid.y += asteroid.vy * dt;
    asteroid.angle += asteroid.spin * dt;
    if (pull.distance < hole.r * 1.25) asteroid.swallow = 0.001;
    // Flung far away: let it go.
    if (pull.distance > Math.hypot(world.width, world.height)) asteroid.dead = true;
  }

  // Ships: barely affected by gravity (they have engines), shoot at asteroids ahead, leave the screen.
  for (const ship of world.ships) {
    if (ship.dead) continue;
    if (ship.swallow > 0) {
      spiralIn(hole, ship, dt);
      if (ship.swallow >= 1) {
        ship.dead = true;
        flash(world, hole.x, hole.y, hole.r * 1.4, '#7df9ff');
      }
      continue;
    }
    const pull = gravity(hole, ship.x, ship.y);
    ship.vx += pull.ax * 0.2 * dt;
    ship.vy += pull.ay * 0.2 * dt;
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    if (pull.distance < hole.r * 1.6) ship.swallow = 0.001;
    if (ship.x < -120 || ship.x > world.width + 120 || ship.y < -120 || ship.y > world.height + 120) ship.dead = true;

    ship.cooldown -= dt;
    if (ship.cooldown <= 0) {
      const target = nearestAhead(world, ship);
      if (target) {
        world.lasers.push({ x1: ship.x, y1: ship.y, x2: target.x, y2: target.y, life: LASER_SECONDS });
        smashAsteroid(world, target, rand);
        ship.cooldown = 1 + rand() * 0.8;
      }
    }
  }

  // Collisions: asteroid with asteroid, and ship with asteroid.
  const free = world.asteroids.filter((a) => !a.dead && a.swallow === 0);
  for (let i = 0; i < free.length; i++) {
    const a = free[i]!;
    for (let j = i + 1; j < free.length; j++) {
      const b = free[j]!;
      if (a.dead || b.dead) continue;
      if (touching(a.x, a.y, a.r, b.x, b.y, b.r)) {
        smashAsteroid(world, a, rand);
        smashAsteroid(world, b, rand);
      }
    }
    for (const ship of world.ships) {
      if (!a.dead && !ship.dead && ship.swallow === 0 && touching(a.x, a.y, a.r, ship.x, ship.y, 9)) {
        explodeShip(world, ship, rand);
        smashAsteroid(world, a, rand);
      }
    }
  }

  // Effects: particles drift (and fall into the hole), lasers and flashes fade.
  for (const particle of world.particles) {
    const pull = gravity(hole, particle.x, particle.y);
    particle.vx = (particle.vx + pull.ax * 0.15 * dt) * (1 - 1.2 * dt);
    particle.vy = (particle.vy + pull.ay * 0.15 * dt) * (1 - 1.2 * dt);
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
    if (pull.distance < hole.r) particle.life = 0;
  }
  for (const laser of world.lasers) laser.life -= dt;
  for (const item of world.flashes) item.life -= dt;

  world.asteroids = world.asteroids.filter((a) => !a.dead);
  world.ships = world.ships.filter((s) => !s.dead);
  world.particles = world.particles.filter((p) => p.life > 0);
  world.lasers = world.lasers.filter((l) => l.life > 0);
  world.flashes = world.flashes.filter((f) => f.life > 0);
}

/** The closest free asteroid in front of the ship and within laser range, if any. */
function nearestAhead(world: World, ship: Ship): Asteroid | null {
  let best: Asteroid | null = null;
  let bestDistance = LASER_RANGE;
  for (const asteroid of world.asteroids) {
    if (asteroid.dead || asteroid.swallow > 0) continue;
    const dx = asteroid.x - ship.x;
    const dy = asteroid.y - ship.y;
    const ahead = dx * ship.vx + dy * ship.vy > 0;
    const distance = Math.hypot(dx, dy);
    if (ahead && distance < bestDistance) {
      best = asteroid;
      bestDistance = distance;
    }
  }
  return best;
}
