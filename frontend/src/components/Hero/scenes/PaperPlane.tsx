'use client';

/**
 * components/Hero/scenes/PaperPlane.tsx
 * Background B12, "Paper plane": the visitor's note as a paper plane flying a long looping route across the
 * hero's stage, through five rings labelled with the layers of the stack. The plane follows the route with CSS
 * offset-path (and turns with it), the route itself streams like a dashed trail, each ring pulses as the plane
 * passes, and a few wind streaks drift by. One SVG, all CSS motion (PaperPlane.module.css).
 * Used by: components/Hero/HeroBackdrop.tsx.
 */
import type { CSSProperties } from 'react';
import { STAGES } from '@/lib/journey';
import styles from './PaperPlane.module.css';

/** The five rings in the 900 x 520 picture, left to right, rising and dipping like a flight. */
const RINGS = [
  { x: 90, y: 380 },
  { x: 290, y: 150 },
  { x: 470, y: 330 },
  { x: 650, y: 120 },
  { x: 830, y: 300 },
];

/** A smooth route through the rings, swinging wide between them: one path, so the plane can ride it end to end. */
const ROUTE = RINGS.slice(1).reduce(
  (d, ring, k) => {
    const from = RINGS[k]!;
    const midX = (from.x + ring.x) / 2;
    return `${d} C ${midX} ${from.y - 60} ${midX} ${ring.y + 60} ${ring.x} ${ring.y}`;
  },
  `M ${RINGS[0]!.x} ${RINGS[0]!.y}`,
);

export function PaperPlane() {
  return (
    <div className={styles.stageArea}>
      <svg className={styles.sky} viewBox="0 0 900 520" preserveAspectRatio="xMidYMid meet">
        {/* Wind: short streaks drifting right to left at different heights and speeds. */}
        {[60, 210, 300, 440].map((y, k) => (
          <line key={y} className={styles.wind} x1="0" y1={y} x2="120" y2={y} style={{ '--k': k } as CSSProperties} />
        ))}

        <path className={styles.trail} d={ROUTE} />

        {RINGS.map((ring, k) => (
          <g key={STAGES[k]?.id ?? k} style={{ '--k': k } as CSSProperties}>
            <circle className={styles.ringOuter} cx={ring.x} cy={ring.y} r="34" />
            <circle className={styles.ringInner} cx={ring.x} cy={ring.y} r="22" />
            <text className={styles.gateLabel} x={ring.x} y={ring.y + 58} textAnchor="middle">
              {STAGES[k]?.name}
            </text>
          </g>
        ))}

        {/* The plane: a folded dart, nose pointing along +x; offset-rotate turns it with the route. */}
        <g className={styles.plane} style={{ offsetPath: `path('${ROUTE}')` }}>
          <polygon points="26,0 -18,-14 -8,0 -18,14" className={styles.planeBody} />
          <polygon points="26,0 -8,0 -18,14" className={styles.planeShade} />
        </g>
      </svg>
    </div>
  );
}
