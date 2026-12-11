'use client';

/**
 * app/lab/SpaceHero.tsx
 * The UI Lab hero: the headline on the left, and behind it a full-width canvas running a small physics world
 * (lib/space-sim.ts, drawn by space-draw.ts): a black hole with a swirling disk, asteroids on decaying orbits
 * that smash into each other and get swallowed, spaceships that shoot them, and skill chips circling the hole
 * whose names keep changing. The starfield shifts with the pointer.
 * The loop runs only while the hero is on screen and the tab is visible, and never simulates more than 1/30 s
 * per frame, so coming back after a while doesn't make the world leap. Visitors who prefer reduced motion get
 * one still frame (redrawn when X-ray is toggled). The canvas is decorative; the skills are listed in hidden
 * text for screen readers.
 * Used by: app/lab/page.tsx.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { pointerRatio } from '@/lib/pointer';
import { createWorld, placeHole, stepWorld } from '@/lib/space-sim';
import styles from './lab.module.css';
import { drawScene, makeStars, RINGS, type Star } from './space-draw';

/** Never simulate more than this per frame: after a tab switch the world shouldn't jump forward. */
const MAX_STEP_SECONDS = 1 / 30;
/** Simulated seconds run before the first frame, so the scene is already busy when the page opens. */
const WARM_UP_SECONDS = 10;

const ALL_SKILLS = [...new Set(RINGS.flatMap((ring) => ring.skills))];

export function SpaceHero({ children }: { children: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** Pointer position over the hero, 0..1. A ref, so moving the mouse never re-renders anything. */
  const pointer = useRef({ x: 0.5, y: 0.5 });
  const reduceMotion = usePrefersReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!section || !canvas || !context) return;
    // Plain consts with non-null types, so the functions below can use them without re-checking.
    const host: HTMLElement = section;
    const surface: HTMLCanvasElement = canvas;
    const ctx: CanvasRenderingContext2D = context;
    const font = getComputedStyle(surface).fontFamily;

    const world = createWorld(1, 1);
    let stars: Star[] = [];
    let clock = 0;
    let frame = 0;
    let lastTime = 0;
    let onScreen = true;
    let tabHidden = document.visibilityState === 'hidden';

    function paint() {
      drawScene(ctx, {
        world,
        stars,
        t: clock,
        pointer: pointer.current,
        font,
        wire: document.documentElement.dataset.xray === 'on',
      });
    }

    /** Matches the canvas to the hero's size and the screen's pixel density, and re-places the black hole. */
    function resize() {
      const { width, height } = host.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      surface.width = Math.round(width * dpr);
      surface.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      world.width = width;
      world.height = height;
      placeHole(world);
      stars = makeStars(width, height, Math.random);
      paint();
    }

    function tick(now: number) {
      const dt = Math.min(MAX_STEP_SECONDS, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      clock += dt;
      stepWorld(world, dt, Math.random);
      paint();
      frame = requestAnimationFrame(tick);
    }

    function start() {
      if (frame || reduceMotion || !onScreen || tabHidden) return;
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }

    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    }

    resize();
    // Warm up: run the world for a while so asteroids are already orbiting on the first frame.
    for (let i = 0; i < WARM_UP_SECONDS * 30; i++) stepWorld(world, 1 / 30, Math.random);
    paint();
    start();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);

    // Pause while the hero is scrolled away or the tab is in the background: no work nobody can see.
    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      if (onScreen) start();
      else stop();
    });
    visibility.observe(host);

    function handleVisibilityChange() {
      tabHidden = document.visibilityState === 'hidden';
      if (tabHidden) stop();
      else start();
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Reduced motion shows one still frame; redraw it when X-ray mode flips the palette.
    const xrayWatcher = new MutationObserver(() => {
      if (reduceMotion) paint();
    });
    xrayWatcher.observe(document.documentElement, { attributes: true, attributeFilter: ['data-xray'] });

    function handlePointerMove(event: PointerEvent) {
      if (event.pointerType === 'touch') return;
      const ratio = pointerRatio(event.clientX, event.clientY, host.getBoundingClientRect());
      if (ratio) pointer.current = ratio;
    }
    function handlePointerLeave() {
      pointer.current = { x: 0.5, y: 0.5 };
    }
    host.addEventListener('pointermove', handlePointerMove);
    host.addEventListener('pointerleave', handlePointerLeave);

    return () => {
      stop();
      resizeObserver.disconnect();
      visibility.disconnect();
      xrayWatcher.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      host.removeEventListener('pointermove', handlePointerMove);
      host.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [reduceMotion]);

  return (
    <section
      ref={sectionRef}
      className={styles.hero}
      data-xray-label="Canvas 2D physics loop: gravity, collisions, requestAnimationFrame"
    >
      <canvas ref={canvasRef} className={styles.space} aria-hidden="true" />
      <div className={styles.scrim} aria-hidden="true" />
      <div className={`container ${styles.heroGrid}`}>{children}</div>
      <p className="visually-hidden">Skills shown orbiting the black hole: {ALL_SKILLS.join(', ')}.</p>
    </section>
  );
}
