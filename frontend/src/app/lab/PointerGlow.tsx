'use client';

/**
 * app/lab/PointerGlow.tsx
 * A wrapper that tells its CSS where the mouse is: it sets --px and --py (0 to 1) on itself while the
 * pointer moves over it, and resets them to the centre when the pointer leaves. The CSS uses them to tilt
 * cards, move a spotlight and shift 3D objects (see lab.module.css).
 * It writes the CSS variables directly, at most once per frame, instead of using React state: the effect
 * follows every mouse move without re-rendering anything.
 * Used by: app/lab/page.tsx.
 */
import { useRef, type PointerEvent, type ReactNode } from 'react';
import { pointerRatio } from '@/lib/pointer';

type PointerGlowProps = {
  className?: string;
  /** Shown as a label while X-ray mode is on. */
  xrayLabel?: string;
  children: ReactNode;
};

export function PointerGlow({ className, xrayLabel, children }: PointerGlowProps) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  function setPosition(x: number, y: number) {
    ref.current?.style.setProperty('--px', x.toFixed(3));
    ref.current?.style.setProperty('--py', y.toFixed(3));
  }

  function handleMove(event: PointerEvent<HTMLDivElement>) {
    // Touch screens have no hovering pointer, so the effect would only jump around under a finger.
    if (event.pointerType === 'touch') return;
    const { clientX, clientY } = event;
    // Many pointermove events can arrive per frame; only the last one before the next paint matters.
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const element = ref.current;
      if (!element) return;
      const ratio = pointerRatio(clientX, clientY, element.getBoundingClientRect());
      if (ratio) setPosition(ratio.x, ratio.y);
    });
  }

  function handleLeave() {
    cancelAnimationFrame(frame.current);
    setPosition(0.5, 0.5);
  }

  return (
    <div
      ref={ref}
      className={className}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      data-xray-label={xrayLabel}
    >
      {children}
    </div>
  );
}
