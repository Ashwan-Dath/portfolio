/**
 * app/lab/space-draw.ts
 * Draws one frame of the UI Lab hero's space scene onto a 2D canvas: a starfield that shifts with the pointer,
 * a black hole with a swirling accretion disk, orbit rings carrying skill chips whose names keep changing,
 * then the asteroids, spaceships, lasers, sparks and flashes from lib/space-sim.ts.
 * Pure drawing: it reads the world and the clock and never changes them. In X-ray mode it draws a blueprint
 * wireframe instead (strokes only, no glow), to match the rest of the site.
 * Used by: app/lab/SpaceHero.tsx.
 */
import type { Asteroid, Ship, World } from '@/lib/space-sim';

export type Star = { x: number; y: number; depth: number; size: number; phase: number };

/** One ring of skill chips: radius in px (scaled to the screen), seconds per lap, chips on the ring, colour. */
export type Ring = { radius: number; seconds: number; reverse: boolean; slots: number; tone: string; skills: string[] };

/** The rings around the black hole: front end inside, back end and databases next, cloud outside. */
export const RINGS: Ring[] = [
  {
    radius: 120,
    seconds: 22,
    reverse: false,
    slots: 3,
    tone: '#2ec4b6',
    skills: ['React', 'Next.js', 'Redux', 'TypeScript', 'JavaScript', 'HTML', 'CSS'],
  },
  {
    radius: 190,
    seconds: 32,
    reverse: true,
    slots: 4,
    tone: '#ff6b2c',
    skills: ['Node.js', 'Express', 'PostgreSQL', 'MySQL', 'Java', 'REST', 'GraphQL'],
  },
  {
    radius: 262,
    seconds: 44,
    reverse: false,
    slots: 5,
    tone: '#ffd23f',
    skills: ['AWS', 'EC2', 'Lambda', 'AppSync', 'Amplify', 'S3', 'DynamoDB', 'Cognito', 'GCP', 'Cloud Run'],
  },
];

/** Seconds a chip shows one name before flipping to the next, and how long the flip takes. */
export const CYCLE_SECONDS = 3.6;
export const FLIP_SECONDS = 0.5;

const SPACE = { ink: '#eef2ff', rock: '#434b63', rockLit: '#b9aa97', hull: '#e4e9ff', text: '#121a33' };
const PRINT = { ink: '#eef3ff', dim: 'rgba(238, 243, 255, 0.6)' };

/** Everything a frame needs besides the context. `font` is the canvas's computed font-family. */
export type Frame = {
  world: World;
  stars: Star[];
  /** Seconds since the scene started. */
  t: number;
  /** Pointer position over the hero, 0..1 on each axis. */
  pointer: { x: number; y: number };
  font: string;
  /** True while X-ray mode is on: draw a blueprint wireframe. */
  wire: boolean;
};

/** A fixed set of stars for a canvas size, in depth layers (far stars are small and move the least). */
export function makeStars(width: number, height: number, rand: () => number): Star[] {
  const count = Math.round((width * height) / 9000);
  return Array.from({ length: count }, () => {
    const depth = rand();
    return { x: rand() * width, y: rand() * height, depth, size: 0.4 + depth * 1.4, phase: rand() * Math.PI * 2 };
  });
}

/**
 * Which name a chip shows at time t, and how squashed it is mid-flip (1 = flat and readable, 0 = edge-on).
 * Slot i on a ring starts on skills[i]; every CYCLE_SECONDS all slots move on by one name, so a ring with
 * fewer slots than skills shows every skill in turn. Slots flip a little after one another, not all at once.
 * The name changes halfway through the flip, while the chip is edge-on, like a split-flap display.
 */
export function chipState(ring: Ring, slot: number, t: number): { label: string; squash: number } {
  const local = t + FLIP_SECONDS + slot * 0.35;
  const cycle = Math.floor(local / CYCLE_SECONDS);
  const phase = local - cycle * CYCLE_SECONDS;
  const showPrevious = phase < FLIP_SECONDS / 2;
  const count = ring.skills.length;
  const index = (((slot + cycle - (showPrevious ? 1 : 0)) % count) + count) % count;
  const squash = phase < FLIP_SECONDS ? Math.abs(Math.cos((phase / FLIP_SECONDS) * Math.PI)) : 1;
  return { label: ring.skills[index] ?? '', squash };
}

/** How much to shrink the rings so the outer one fits the screen (1 = full size). */
export function ringScale(world: World): number {
  const narrow = world.width < 760;
  const room = narrow
    ? Math.min(world.width * 0.46, world.height * 0.26)
    : Math.min(world.width * 0.27, world.height * 0.42);
  const outer = RINGS[RINGS.length - 1]?.radius ?? 1;
  return Math.min(1, room / outer);
}

/** Draws everything for one frame. The context is already scaled for the device pixel ratio. */
export function drawScene(ctx: CanvasRenderingContext2D, frame: Frame): void {
  const { world } = frame;
  ctx.clearRect(0, 0, world.width, world.height);
  drawStars(ctx, frame);
  drawHoleGlow(ctx, frame);
  drawRings(ctx, frame);
  for (const asteroid of world.asteroids) drawAsteroid(ctx, asteroid, frame);
  drawLasers(ctx, frame);
  for (const ship of world.ships) drawShip(ctx, ship, frame);
  drawParticles(ctx, frame);
  drawFlashes(ctx, frame);
  drawHole(ctx, frame);
  drawChips(ctx, frame);
  // Leave the context clean for the next frame.
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.setLineDash([]);
}

function drawStars(ctx: CanvasRenderingContext2D, { stars, t, pointer, wire, world }: Frame): void {
  const shiftX = (pointer.x - 0.5) * 36;
  const shiftY = (pointer.y - 0.5) * 24;
  ctx.fillStyle = wire ? PRINT.ink : SPACE.ink;
  for (const star of stars) {
    // Twinkle, and parallax: near stars (high depth) move more with the pointer.
    const twinkle = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * (0.8 + star.depth * 1.6) + star.phase));
    const x = star.x - shiftX * star.depth;
    const y = star.y - shiftY * star.depth;
    if (x < -2 || x > world.width + 2 || y < -2 || y > world.height + 2) continue;
    ctx.globalAlpha = (wire ? 0.5 : 0.85) * twinkle;
    ctx.beginPath();
    ctx.arc(x, y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The warm haze around the black hole: hot matter falling in, and light bent around the edge. */
function drawHoleGlow(ctx: CanvasRenderingContext2D, { world, wire }: Frame): void {
  if (wire) return;
  const { hole } = world;
  const glow = ctx.createRadialGradient(hole.x, hole.y, hole.r, hole.x, hole.y, hole.r * 7);
  glow.addColorStop(0, 'rgba(255, 170, 90, 0.5)');
  glow.addColorStop(0.35, 'rgba(255, 107, 44, 0.16)');
  glow.addColorStop(1, 'rgba(255, 107, 44, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(hole.x - hole.r * 7, hole.y - hole.r * 7, hole.r * 14, hole.r * 14);
}

/** The dashed orbit rings the chips ride on. */
function drawRings(ctx: CanvasRenderingContext2D, { world, wire }: Frame): void {
  const scale = ringScale(world);
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 6]);
  for (const ring of RINGS) {
    ctx.strokeStyle = wire ? PRINT.dim : hexAlpha(ring.tone, 0.28);
    ctx.beginPath();
    ctx.arc(world.hole.x, world.hole.y, ring.radius * scale, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

/** The black hole: a swirling disk of hot matter, a black disc, and a thin bright ring of bent light. */
function drawHole(ctx: CanvasRenderingContext2D, { world, t, wire }: Frame): void {
  const { hole } = world;
  if (!wire) {
    // Swirl: dashed arcs at different radii turning at different speeds, drawn with additive light.
    ctx.globalCompositeOperation = 'lighter';
    const bands: [number, number, string, number][] = [
      [1.25, 6, '#ffd23f', 1.9],
      [1.55, 5, '#ff6b2c', -1.3],
      [1.9, 3.5, '#ff9d6b', 0.9],
      [2.3, 2, '#7df9ff', -0.6],
    ];
    for (const [factor, width, color, speed] of bands) {
      const r = hole.r * factor;
      ctx.strokeStyle = hexAlpha(color, 0.55);
      ctx.lineWidth = width;
      ctx.setLineDash([r * 0.9, r * 0.5, r * 0.3, r * 0.7]);
      ctx.lineDashOffset = -t * speed * r;
      ctx.beginPath();
      ctx.arc(hole.x, hole.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.lineDashOffset = 0;
    ctx.setLineDash([]);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.beginPath();
  ctx.arc(hole.x, hole.y, hole.r, 0, Math.PI * 2);
  if (!wire) {
    ctx.fillStyle = '#02030a';
    ctx.fill();
  }
  ctx.lineWidth = wire ? 1.5 : 1.8;
  ctx.strokeStyle = wire ? PRINT.ink : 'rgba(255, 244, 228, 0.95)';
  ctx.stroke();
  if (wire) {
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = PRINT.dim;
    for (const factor of [1.5, 2.1]) {
      ctx.beginPath();
      ctx.arc(hole.x, hole.y, hole.r * factor, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
}

/** Skill chips riding the rings. Each flips to the next name on its own beat (see chipState). */
function drawChips(ctx: CanvasRenderingContext2D, { world, t, wire, font }: Frame): void {
  const scale = ringScale(world);
  const fontSize = world.width < 760 ? 11 : 12.5;
  ctx.font = `600 ${fontSize}px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const ring of RINGS) {
    const direction = ring.reverse ? -1 : 1;
    for (let slot = 0; slot < ring.slots; slot++) {
      const angle = (slot / ring.slots + (t / ring.seconds) * direction) * Math.PI * 2;
      const x = world.hole.x + Math.cos(angle) * ring.radius * scale;
      const y = world.hole.y + Math.sin(angle) * ring.radius * scale;
      const { label, squash } = chipState(ring, slot, t);
      const width = ctx.measureText(label).width + 20;
      const height = 24;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, Math.max(0.04, squash));
      roundRect(ctx, -width / 2, -height / 2, width, height, 12);
      if (wire) {
        ctx.strokeStyle = PRINT.ink;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = PRINT.ink;
      } else {
        ctx.shadowColor = ring.tone;
        ctx.shadowBlur = 14;
        ctx.fillStyle = ring.tone;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = SPACE.text;
      }
      ctx.fillText(label, 0, 1);
      ctx.restore();
    }
  }
}

/** A lumpy rock, lit from the black hole's side, spinning. Being swallowed stretches it into a streak. */
function drawAsteroid(ctx: CanvasRenderingContext2D, asteroid: Asteroid, { world, wire }: Frame): void {
  const { hole } = world;
  const toHole = Math.atan2(hole.y - asteroid.y, hole.x - asteroid.x);
  ctx.save();
  ctx.translate(asteroid.x, asteroid.y);
  if (asteroid.swallow > 0) {
    // Spaghettification: stretched along its orbit, thinned across it, fading as it goes.
    ctx.rotate(toHole + Math.PI / 2);
    ctx.scale(1 - asteroid.swallow * 0.75, 1 + asteroid.swallow * 3);
    ctx.globalAlpha = 1 - asteroid.swallow * 0.7;
  }
  ctx.rotate(asteroid.angle);
  ctx.beginPath();
  asteroid.shape.forEach((bump, index) => {
    const a = (index / asteroid.shape.length) * Math.PI * 2;
    const r = asteroid.r * bump;
    if (index === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  });
  ctx.closePath();
  if (wire) {
    ctx.strokeStyle = PRINT.ink;
    ctx.lineWidth = 1;
    ctx.stroke();
  } else {
    // The side facing the hole is lit by the disk's glow.
    const lit = toHole - asteroid.angle;
    const shade = ctx.createLinearGradient(
      Math.cos(lit) * asteroid.r,
      Math.sin(lit) * asteroid.r,
      -Math.cos(lit) * asteroid.r,
      -Math.sin(lit) * asteroid.r,
    );
    shade.addColorStop(0, asteroid.swallow > 0 ? '#ffb27a' : SPACE.rockLit);
    shade.addColorStop(1, SPACE.rock);
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

/** A dart-shaped ship pointing where it flies, with a flickering engine flame behind it. */
function drawShip(ctx: CanvasRenderingContext2D, ship: Ship, { world, t, wire }: Frame): void {
  const heading =
    ship.swallow > 0
      ? Math.atan2(ship.y - world.hole.y, ship.x - world.hole.x) + Math.PI / 2 + ship.swallow * 6
      : Math.atan2(ship.vy, ship.vx);
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(heading);
  if (ship.swallow > 0) {
    ctx.scale(1 + ship.swallow * 2.5, 1 - ship.swallow * 0.7);
    ctx.globalAlpha = 1 - ship.swallow * 0.6;
  }
  if (!wire) {
    ctx.globalCompositeOperation = 'lighter';
    const flame = 14 + Math.sin(t * 40) * 3;
    const fire = ctx.createLinearGradient(-10, 0, -10 - flame, 0);
    fire.addColorStop(0, 'rgba(255, 210, 63, 0.95)');
    fire.addColorStop(1, 'rgba(255, 107, 44, 0)');
    ctx.fillStyle = fire;
    ctx.beginPath();
    ctx.moveTo(-10, -3);
    ctx.lineTo(-10 - flame, 0);
    ctx.lineTo(-10, 3);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-8, -8);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  if (wire) {
    ctx.strokeStyle = PRINT.ink;
    ctx.lineWidth = 1;
    ctx.stroke();
  } else {
    ctx.fillStyle = SPACE.hull;
    ctx.fill();
    ctx.fillStyle = '#2ec4b6';
    ctx.beginPath();
    ctx.ellipse(4, 0, 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLasers(ctx: CanvasRenderingContext2D, { world, wire }: Frame): void {
  for (const laser of world.lasers) {
    ctx.globalAlpha = Math.max(0, Math.min(1, laser.life / 0.18));
    ctx.beginPath();
    ctx.moveTo(laser.x1, laser.y1);
    ctx.lineTo(laser.x2, laser.y2);
    if (!wire) {
      ctx.strokeStyle = 'rgba(125, 249, 255, 0.35)';
      ctx.lineWidth = 6;
      ctx.stroke();
    }
    ctx.strokeStyle = wire ? PRINT.ink : '#e8fdff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx: CanvasRenderingContext2D, { world, wire }: Frame): void {
  if (!wire) ctx.globalCompositeOperation = 'lighter';
  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = wire ? PRINT.ink : particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

/** Expanding rings of light where something smashed or was swallowed. */
function drawFlashes(ctx: CanvasRenderingContext2D, { world, wire }: Frame): void {
  for (const flash of world.flashes) {
    const progress = 1 - flash.life / flash.maxLife;
    ctx.globalAlpha = (1 - progress) * (wire ? 0.8 : 0.9);
    ctx.strokeStyle = wire ? PRINT.ink : flash.color;
    ctx.lineWidth = wire ? 1 : 2.5 * (1 - progress) + 0.5;
    ctx.beginPath();
    ctx.arc(flash.x, flash.y, flash.r * (1 + progress * 2.4), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** '#rrggbb' plus an alpha, as an rgba() string. */
function hexAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
