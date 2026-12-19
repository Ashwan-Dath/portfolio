'use client';

/**
 * components/Hero/HeroBackdrop.tsx
 * The hero's background, in one of five styles under evaluation (design/variants.ts picks which):
 *   B1 dot field: a grid of tiny dots breathing in waves, swelling near the pointer (a canvas, this file).
 *   B2 data streams: thin lines with light pulses racing left to right at different speeds.
 *   B3 wireframe sphere: one big line-drawn globe turning slowly behind the right side.
 *   B4 scanning grid: a teal scan line sweeping the drafting grid, an orange pulse behind the cards.
 *   B5 orbit rings: dashed rings with glowing satellites circling behind the top right.
 *   B6 isometric block wave: a field of 3D blocks rising and falling in a wave (CSS 3D).
 *   B7 wave terrain: a wireframe sea of lines flowing towards you, in perspective (a canvas).
 *   B8 constellation: drifting points joined by lines when they come close; the pointer pulls them (a canvas).
 *   B9 morphing blobs: three big saturated shapes slowly changing form and drifting.
 *   B10 stack diorama, B11 paper plane, B12 giant robot: scenes with real objects (scenes/*). These get the
 *   "stage" layout: data-stage="on" on <html> moves the cards below the headline so the scene has room.
 * All decorative (hidden from assistive technology); still for visitors who prefer reduced motion. Styles live
 * in HeroBackdrop.module.css. Once the owner has chosen, the other four go.
 * Used by: components/Hero/Hero.tsx.
 */
import { useEffect, useRef, type CSSProperties, type RefObject } from 'react';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { STAGE_BACKGROUNDS, useDesignVariant } from '@/design/variants';
import styles from './HeroBackdrop.module.css';
import { Diorama } from './scenes/Diorama';
import { GiantRobot } from './scenes/GiantRobot';
import { PaperPlane } from './scenes/PaperPlane';

const vars = (values: Record<string, string | number>) => values as CSSProperties;

export function HeroBackdrop() {
  const variant = useDesignVariant('bg');

  // The stage layout is CSS (Hero.module.css, Guestbook.module.css) keyed on <html data-stage>.
  useEffect(() => {
    document.documentElement.dataset.stage = STAGE_BACKGROUNDS.has(variant) ? 'on' : 'off';
    return () => {
      delete document.documentElement.dataset.stage;
    };
  }, [variant]);

  return (
    <div className={styles.backdrop} aria-hidden="true">
      {variant === 'b1' && <DotField />}
      {variant === 'b2' && <Streams />}
      {variant === 'b3' && <Sphere />}
      {variant === 'b4' && <ScanGrid />}
      {variant === 'b5' && <Orbits />}
      {variant === 'b6' && <Blocks />}
      {variant === 'b7' && <Terrain />}
      {variant === 'b8' && <Constellation />}
      {variant === 'b9' && <Blobs />}
      {variant === 'b10' && <Diorama />}
      {variant === 'b11' && <PaperPlane />}
      {variant === 'b12' && <GiantRobot />}
    </div>
  );
}

/* ---------- B1: dot field ---------- */

/** Spacing between dots, in CSS pixels. */
const DOT_STEP = 22;

function DotField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduceMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const surface: HTMLCanvasElement = canvas;
    const ctx: CanvasRenderingContext2D = context;
    let width = 0;
    let height = 0;
    let frame = 0;
    let clock = 0;
    let last = 0;
    let onScreen = true;
    const pointer = { x: -9999, y: -9999 };

    function paint() {
      // Colours follow the theme: ultramarine on paper, periwinkle in the dark; teal near the pointer.
      const dark = document.documentElement.dataset.theme === 'dark';
      const base = dark ? '127, 163, 255' : '30, 78, 208';
      ctx.clearRect(0, 0, width, height);
      for (let y = DOT_STEP / 2; y < height; y += DOT_STEP) {
        for (let x = DOT_STEP / 2; x < width; x += DOT_STEP) {
          const distance = Math.hypot(x - pointer.x, y - pointer.y);
          const near = Math.max(0, 1 - distance / 140);
          const wave = 0.5 + 0.5 * Math.sin(clock * 1.1 + x * 0.018 + y * 0.028);
          const radius = 0.7 + wave * 0.9 + near * 2.4;
          const alpha = (dark ? 0.1 : 0.08) + wave * (dark ? 0.16 : 0.1) + near * 0.6;
          ctx.fillStyle = near > 0.05 ? `rgba(46, 196, 182, ${alpha})` : `rgba(${base}, ${alpha})`;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function resize() {
      const rect = surface.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = rect.width;
      height = rect.height;
      surface.width = Math.round(width * dpr);
      surface.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint();
    }

    function tick(now: number) {
      clock += Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      paint();
      frame = requestAnimationFrame(tick);
    }
    function start() {
      if (frame || reduceMotion || !onScreen || document.visibilityState === 'hidden') return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    }

    // The canvas sits behind the content, so pointer events never reach it: the window is listened to instead.
    function onMove(event: PointerEvent) {
      const rect = surface.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    }
    function onVisibility() {
      if (document.visibilityState === 'hidden') stop();
      else start();
    }

    resize();
    start();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(surface);
    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      if (onScreen) start();
      else stop();
    });
    visibility.observe(surface);
    window.addEventListener('pointermove', onMove);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      resizeObserver.disconnect();
      visibility.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [reduceMotion]);

  return <canvas ref={canvasRef} className={styles.dots} />;
}

/* ---------- B2: data streams ---------- */

/** Sixteen lines; speeds and starting offsets come from the index, so the server and browser render the same. */
const STREAMS = Array.from({ length: 16 }, (_, k) => ({
  top: 4 + k * 6,
  seconds: 5 + ((k * 7) % 5),
  delay: -((k * 3) % 8),
  opacity: 0.35 + ((k * 5) % 7) / 10,
}));

function Streams() {
  return (
    <div className={styles.streams}>
      {STREAMS.map((line, k) => (
        <i key={k} className={styles.stream} style={vars({ '--top': `${line.top}%`, '--d': `${line.seconds}s`, '--delay': `${line.delay}s`, '--o': line.opacity })}>
          <span />
        </i>
      ))}
    </div>
  );
}

/* ---------- B3: wireframe sphere ---------- */

function Sphere() {
  return (
    <div className={styles.sphereParallax}>
      <div className={styles.sphere}>
        {Array.from({ length: 8 }, (_, k) => (
          <i key={`m${k}`} className={styles.meridian} style={vars({ '--n': k })} />
        ))}
        {[-2, -1, 0, 1, 2].map((k) => (
          <i key={`p${k}`} className={styles.parallel} style={vars({ '--z': `${k * 42}px`, '--s': Math.cos((k * Math.PI) / 6).toFixed(3) })} />
        ))}
      </div>
    </div>
  );
}

/* ---------- B4: scanning grid ---------- */

function ScanGrid() {
  return (
    <div className={styles.scan}>
      <span className={styles.scanLine} />
      <span className={styles.scanPulse} />
    </div>
  );
}

/* ---------- B5: orbit rings ---------- */

const ORBIT_TONES = ['#ff6b2c', '#2ec4b6', '#ffd23f', '#7fa3ff'];

function Orbits() {
  return (
    <div className={styles.orbitsParallax}>
      <div className={styles.orbits}>
        {ORBIT_TONES.map((tone, k) => (
          <i key={tone} className={styles.orbit} style={vars({ '--k': k, '--c': tone })} />
        ))}
      </div>
    </div>
  );
}

/* ---------- B6: isometric block wave ---------- */

const BLOCK_COLUMNS = 12;
const BLOCK_ROWS = 6;
const BLOCK_TONES = ['#2ec4b6', '#33427a', '#1e4ed0'];

function Blocks() {
  return (
    <div className={styles.blocks}>
      <div className={styles.blockGrid}>
        {Array.from({ length: BLOCK_COLUMNS * BLOCK_ROWS }, (_, k) => {
          const x = k % BLOCK_COLUMNS;
          const y = Math.floor(k / BLOCK_COLUMNS);
          return <i key={k} className={styles.block} style={vars({ '--x': x, '--y': y, '--c': BLOCK_TONES[(x + y) % 3] ?? '#2ec4b6' })} />;
        })}
      </div>
    </div>
  );
}

/* ---------- B7 and B8: canvas scenes share one small frame loop ---------- */

type Painter = (ctx: CanvasRenderingContext2D, width: number, height: number, clock: number, pointer: { x: number; y: number }) => void;

/**
 * Runs `paint` every frame on a canvas that fills its parent: sized for the pixel ratio, paused when scrolled
 * away or the tab is hidden, one frame only under reduced motion, pointer position taken from the window
 * (the canvas sits behind the content, so it never receives pointer events itself).
 */
function useSceneCanvas(canvasRef: RefObject<HTMLCanvasElement | null>, paint: Painter) {
  const reduceMotion = usePrefersReducedMotion();
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const surface: HTMLCanvasElement = canvas;
    const ctx: CanvasRenderingContext2D = context;
    let width = 0;
    let height = 0;
    let frame = 0;
    let clock = 0;
    let last = 0;
    let onScreen = true;
    const pointer = { x: -9999, y: -9999 };

    const draw = () => paint(ctx, width, height, clock, pointer);
    function resize() {
      const rect = surface.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = rect.width;
      height = rect.height;
      surface.width = Math.round(width * dpr);
      surface.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }
    function tick(now: number) {
      clock += Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      draw();
      frame = requestAnimationFrame(tick);
    }
    function start() {
      if (frame || reduceMotion || !onScreen || document.visibilityState === 'hidden') return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    function onMove(event: PointerEvent) {
      const rect = surface.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    }
    function onVisibility() {
      if (document.visibilityState === 'hidden') stop();
      else start();
    }

    resize();
    start();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(surface);
    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      if (onScreen) start();
      else stop();
    });
    visibility.observe(surface);
    window.addEventListener('pointermove', onMove);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      resizeObserver.disconnect();
      visibility.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [canvasRef, paint, reduceMotion]);
}

/** The line colour for a canvas scene, following the theme. */
function sceneInk(): string {
  return document.documentElement.dataset.theme === 'dark' ? '127, 163, 255' : '30, 78, 208';
}

/** B7: rows of a wireframe sea in perspective, the far rows small and faint, waves rolling towards the viewer. */
const paintTerrain: Painter = (ctx, width, height, clock) => {
  ctx.clearRect(0, 0, width, height);
  const ink = sceneInk();
  const horizon = height * 0.3;
  const rows = 26;
  ctx.lineWidth = 1;
  for (let r = 1; r <= rows; r++) {
    const depth = r / rows; // 0 far, 1 near
    const y = horizon + depth * depth * (height - horizon) * 1.05;
    const amplitude = 4 + depth * 26;
    ctx.strokeStyle = `rgba(${ink}, ${0.08 + depth * 0.3})`;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 12) {
      const wave = Math.sin(x * 0.012 + clock * 1.3 + r * 0.55) * amplitude + Math.sin(x * 0.031 - clock * 0.8 + r) * amplitude * 0.35;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
};

function Terrain() {
  const ref = useRef<HTMLCanvasElement>(null);
  useSceneCanvas(ref, paintTerrain);
  return <canvas ref={ref} className={styles.terrain} />;
}

/** B8: drifting points, lines between close pairs, the pointer pulling nearby points towards it. */
type Mote = { x: number; y: number; vx: number; vy: number };
let motes: Mote[] = [];

const paintConstellation: Painter = (ctx, width, height, _clock, pointer) => {
  const wanted = Math.round((width * height) / 14000);
  while (motes.length < wanted) motes.push({ x: Math.random() * width, y: Math.random() * height, vx: (Math.random() - 0.5) * 24, vy: (Math.random() - 0.5) * 24 });
  if (motes.length > wanted) motes = motes.slice(0, wanted);
  const ink = sceneInk();
  ctx.clearRect(0, 0, width, height);
  for (const mote of motes) {
    // A gentle pull towards the pointer, then drift; bounce off the edges.
    const dx = pointer.x - mote.x;
    const dy = pointer.y - mote.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 180 && distance > 1) {
      mote.vx += (dx / distance) * 0.35;
      mote.vy += (dy / distance) * 0.35;
    }
    mote.vx *= 0.995;
    mote.vy *= 0.995;
    mote.x += mote.vx / 60;
    mote.y += mote.vy / 60;
    if (mote.x < 0 || mote.x > width) mote.vx *= -1;
    if (mote.y < 0 || mote.y > height) mote.vy *= -1;
  }
  ctx.lineWidth = 1;
  for (let i = 0; i < motes.length; i++) {
    const a = motes[i]!;
    for (let j = i + 1; j < motes.length; j++) {
      const b = motes[j]!;
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (distance > 120) continue;
      ctx.strokeStyle = `rgba(${ink}, ${(1 - distance / 120) * 0.35})`;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    const nearPointer = Math.hypot(a.x - pointer.x, a.y - pointer.y) < 180;
    ctx.fillStyle = nearPointer ? 'rgba(46, 196, 182, 0.9)' : `rgba(${ink}, 0.7)`;
    ctx.beginPath();
    ctx.arc(a.x, a.y, nearPointer ? 2.6 : 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
};

function Constellation() {
  const ref = useRef<HTMLCanvasElement>(null);
  useSceneCanvas(ref, paintConstellation);
  return <canvas ref={ref} className={styles.constellation} />;
}

/* ---------- B9: morphing blobs ---------- */

function Blobs() {
  return (
    <div className={styles.blobs}>
      <i className={`${styles.blob} ${styles.blobTeal}`} />
      <i className={`${styles.blob} ${styles.blobOrange}`} />
      <i className={`${styles.blob} ${styles.blobBlue}`} />
    </div>
  );
}
