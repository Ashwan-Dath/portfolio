'use client';

/**
 * components/Hero/scenes/GiantRobot.tsx
 * Background B13, "Giant robot": the site's assistant robot, three times its usual size, standing on the hero's
 * stage and performing its moves one after another (dance, karate, backflip...) with a short rest between them,
 * looking around while it rests. The same Robot3D component the chat widget uses, so it is the same character.
 * Used by: components/Hero/HeroBackdrop.tsx.
 */
import { useEffect, useState } from 'react';
import { ACTS } from '@/components/ChatWidget/ChatWidget';
import { Robot3D, type RobotAct } from '@/components/ChatWidget/Robot3D';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import styles from './GiantRobot.module.css';

/** Rest between moves, in ms. */
const REST_MS = 2600;

export function GiantRobot() {
  const [act, setAct] = useState<RobotAct>('none');
  const reduceMotion = usePrefersReducedMotion();

  // A loop: rest, pick a move (never the same twice), play it for its length, rest again.
  useEffect(() => {
    if (reduceMotion) return;
    let timer = 0;
    let last: RobotAct = 'none';
    const rest = () => {
      setAct('none');
      timer = window.setTimeout(perform, REST_MS);
    };
    const perform = () => {
      const choices = ACTS.filter((move) => move.id !== last);
      const move = choices[Math.floor(Math.random() * choices.length)] ?? ACTS[0]!;
      last = move.id;
      setAct(move.id);
      timer = window.setTimeout(rest, move.ms + 200);
    };
    timer = window.setTimeout(perform, 1200);
    return () => window.clearTimeout(timer);
  }, [reduceMotion]);

  return (
    <div className={styles.stageArea}>
      <div className={styles.floor} />
      <div className={styles.scale}>
        <Robot3D phase="idle" moving={false} facing="front" talking={false} pointAngle={null} act={act} />
      </div>
    </div>
  );
}
