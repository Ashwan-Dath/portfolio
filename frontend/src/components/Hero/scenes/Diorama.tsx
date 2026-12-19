'use client';

/**
 * components/Hero/scenes/Diorama.tsx
 * Background B10, "Stack diorama": the five layers of the stack as little 3D objects on floating platforms,
 * laid out diagonally across the hero's stage, joined by light beams, with the note (a glowing orb) hopping from
 * platform to platform forever. Everything is CSS 3D (boxes built from six faces, like the robot), seen from the
 * Lab's isometric angle, and the whole scene leans against the pointer. Styles: Diorama.module.css.
 * Used by: components/Hero/HeroBackdrop.tsx.
 */
import type { CSSProperties } from 'react';
import { STAGES } from '@/lib/journey';
import styles from './Diorama.module.css';

const vars = (values: Record<string, string | number>) => values as CSSProperties;

/** Platform positions on the ground plane (px), back-left to front-right, and each layer's colour and object. */
const PLATFORMS = [
  { x: 0, y: 0, c: '#fff4e4', kind: 'browser' },
  { x: 150, y: 70, c: '#33427a', kind: 'server' },
  { x: 300, y: 140, c: '#2ec4b6', kind: 'network' },
  { x: 450, y: 210, c: '#ff6b2c', kind: 'api' },
  { x: 600, y: 280, c: '#1e4ed0', kind: 'database' },
] as const;

/** A six-faced box, --w/--h/--d in px, coloured by --c (the CSS shades each face). */
function Box({ w, h, d, className, children }: { w: number; h: number; d: number; className?: string; children?: React.ReactNode }) {
  return (
    <div className={`${styles.box} ${className ?? ''}`} style={vars({ '--w': w, '--h': h, '--d': d })}>
      <i className={styles.faceFront}>{children}</i>
      <i className={styles.faceBack} />
      <i className={styles.faceLeft} />
      <i className={styles.faceRight} />
      <i className={styles.faceTop} />
      <i className={styles.faceBottom} />
    </div>
  );
}

/** The object standing on a platform, by layer. */
function Thing({ kind }: { kind: (typeof PLATFORMS)[number]['kind'] }) {
  switch (kind) {
    case 'browser':
      return (
        <Box w={84} h={56} d={6} className={styles.browser}>
          <span className={styles.screen} />
        </Box>
      );
    case 'server':
      return (
        <Box w={40} h={74} d={40} className={styles.server}>
          <span className={styles.leds} />
        </Box>
      );
    case 'network':
      return <div className={styles.ring} />;
    case 'api':
      return (
        <Box w={56} h={44} d={56} className={styles.api}>
          <span className={styles.ports} />
        </Box>
      );
    case 'database':
      return <Box w={48} h={60} d={48} className={styles.database} />;
  }
}

export function Diorama() {
  return (
    <div className={styles.stageArea}>
      <div className={styles.parallax}>
        <div className={styles.ground}>
          {/* Beams between consecutive platforms, lying on the ground. */}
          {PLATFORMS.slice(1).map((to, k) => {
            const from = PLATFORMS[k]!;
            const length = Math.hypot(to.x - from.x, to.y - from.y);
            const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
            return <i key={k} className={styles.beam} style={vars({ '--x': from.x, '--y': from.y, '--len': length, '--angle': `${angle}deg`, '--k': k })} />;
          })}

          {PLATFORMS.map((platform, k) => (
            <div key={platform.kind} className={styles.platform} style={vars({ '--x': platform.x, '--y': platform.y, '--c': platform.c, '--k': k })}>
              <Box w={120} h={14} d={120} className={styles.slab} />
              <div className={styles.stand}>
                <Thing kind={platform.kind} />
              </div>
              <span className={styles.label}>{STAGES[k]?.name}</span>
            </div>
          ))}

          {/* The note: hops along the platforms, lighting each one as it lands (see the keyframes). */}
          <i className={styles.orb} />
        </div>
      </div>
    </div>
  );
}
