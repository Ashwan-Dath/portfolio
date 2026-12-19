'use client';

/**
 * design/variants.ts
 * The design options under evaluation: five hero backgrounds and three "request after Send" animations. The
 * visitor's (owner's) choice is kept in localStorage and read with useSyncExternalStore, so every component that
 * renders a variant agrees and nothing flashes on hydration (the server always renders the defaults).
 * Temporary: once the owner has chosen, the losing variants and the picker (DesignPicker.tsx) are deleted.
 * Used by: design/DesignPicker.tsx, components/Hero/HeroBackdrop.tsx, components/RequestJourney.
 */
import { useSyncExternalStore } from 'react';

export type BgVariant = 'b1' | 'b2' | 'b3' | 'b4' | 'b5' | 'b6' | 'b7' | 'b8' | 'b9' | 'b10' | 'b11' | 'b12';
export type JourneyVariant = 'ja' | 'jb' | 'jc' | 'jd' | 'je' | 'jf' | 'jg' | 'jh' | 'ji';

/** Backgrounds that are scenes with real objects: they get the stage layout (copy top left, cards below). */
export const STAGE_BACKGROUNDS: ReadonlySet<BgVariant> = new Set<BgVariant>(['b10', 'b11', 'b12']);

export const BG_OPTIONS: ReadonlyArray<{ id: BgVariant; name: string }> = [
  { id: 'b1', name: 'Dot field' },
  { id: 'b2', name: 'Data streams' },
  { id: 'b3', name: 'Wireframe sphere' },
  { id: 'b4', name: 'Scanning grid' },
  { id: 'b5', name: 'Orbit rings' },
  { id: 'b6', name: 'Isometric block wave' },
  { id: 'b7', name: 'Wave terrain' },
  { id: 'b8', name: 'Constellation' },
  { id: 'b9', name: 'Morphing blobs' },
  { id: 'b10', name: 'Stack diorama (stage)' },
  { id: 'b11', name: 'Paper plane (stage)' },
  { id: 'b12', name: 'Giant robot (stage)' },
];

export const JOURNEY_OPTIONS: ReadonlyArray<{ id: JourneyVariant; name: string }> = [
  { id: 'ja', name: 'Metro line' },
  { id: 'jb', name: 'Pipeline gates' },
  { id: 'jc', name: 'Console log' },
  { id: 'jd', name: 'Metro, horizontal' },
  { id: 'je', name: 'Metro, curved route' },
  { id: 'jf', name: 'Metro, round trip' },
  { id: 'jg', name: 'Receipt printer' },
  { id: 'jh', name: 'Race lanes' },
  { id: 'ji', name: 'Dominoes' },
];

type Kind = 'bg' | 'journey';
type Value<K extends Kind> = K extends 'bg' ? BgVariant : JourneyVariant;

const DEFAULTS: { bg: BgVariant; journey: JourneyVariant } = { bg: 'b2', journey: 'ja' };
const KEYS: Record<Kind, string> = { bg: 'design:bg', journey: 'design:journey' };

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function isKnown<K extends Kind>(kind: K, value: string | null): value is Value<K> {
  const options: ReadonlyArray<{ id: string }> = kind === 'bg' ? BG_OPTIONS : JOURNEY_OPTIONS;
  return options.some((option) => option.id === value);
}

/** The saved choice, or the default. localStorage can throw (private mode), which also means the default. */
function read<K extends Kind>(kind: K): Value<K> {
  try {
    const value = window.localStorage.getItem(KEYS[kind]);
    if (isKnown(kind, value)) return value;
  } catch {
    // fall through to the default
  }
  return DEFAULTS[kind] as Value<K>;
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  // Another tab changed a choice: follow it.
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEYS.bg || event.key === KEYS.journey) notify();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onStorage);
  };
}

/** The current choice for one kind. On the server (and before hydration) it is the default. */
export function useDesignVariant<K extends Kind>(kind: K): Value<K> {
  return useSyncExternalStore(
    subscribe,
    () => read(kind),
    () => DEFAULTS[kind] as Value<K>,
  );
}

export function setDesignVariant<K extends Kind>(kind: K, value: Value<K>): void {
  try {
    window.localStorage.setItem(KEYS[kind], value);
  } catch {
    // Storage blocked: nothing to remember; the page keeps the default.
  }
  notify();
}
