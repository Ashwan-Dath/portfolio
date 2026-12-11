/**
 * lib/pointer.ts
 * Where the pointer sits inside an element, as two numbers from 0 to 1 (0.5, 0.5 is the centre).
 * The UI Lab page feeds these into CSS variables to tilt cards, move a spotlight and shift 3D objects.
 * Used by: app/lab/PointerGlow.tsx.
 */

/** The parts of a DOMRect this needs (lets tests pass plain objects). */
export type Box = { left: number; top: number; width: number; height: number };

/** Pointer position inside `box` as 0..1 on each axis, clamped to the edges; null for an empty box. */
export function pointerRatio(clientX: number, clientY: number, box: Box): { x: number; y: number } | null {
  if (box.width <= 0 || box.height <= 0) return null;
  const clamp = (value: number) => Math.min(1, Math.max(0, value));
  return { x: clamp((clientX - box.left) / box.width), y: clamp((clientY - box.top) / box.height) };
}
