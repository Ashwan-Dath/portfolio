'use client';

/**
 * design/DesignPicker.tsx
 * A small floating panel (bottom left) for choosing between the design options being evaluated: the hero
 * background and the "request after Send" animation. The choice applies at once and is remembered.
 * Temporary: delete this file, its import in app/layout.tsx and design/variants.ts once a design is chosen.
 * Used by: app/layout.tsx.
 */
import { useState } from 'react';
import styles from './DesignPicker.module.css';
import { BG_OPTIONS, JOURNEY_OPTIONS, setDesignVariant, useDesignVariant } from './variants';

export function DesignPicker() {
  const [open, setOpen] = useState(false);
  const bg = useDesignVariant('bg');
  const journey = useDesignVariant('journey');

  return (
    <div className={styles.picker}>
      <button type="button" className={styles.toggle} onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        Design options
      </button>
      {open && (
        <div className={styles.panel}>
          <fieldset className={styles.group}>
            <legend className={styles.legend}>Hero background</legend>
            {BG_OPTIONS.map((option) => (
              <label key={option.id} className={styles.option}>
                <input type="radio" name="design-bg" checked={bg === option.id} onChange={() => setDesignVariant('bg', option.id)} />
                <span className={styles.code}>{option.id.toUpperCase()}</span> {option.name}
              </label>
            ))}
          </fieldset>
          <fieldset className={styles.group}>
            <legend className={styles.legend}>After Send</legend>
            {JOURNEY_OPTIONS.map((option) => (
              <label key={option.id} className={styles.option}>
                <input
                  type="radio"
                  name="design-journey"
                  checked={journey === option.id}
                  onChange={() => setDesignVariant('journey', option.id)}
                />
                <span className={styles.code}>{option.id.toUpperCase()}</span> {option.name}
              </label>
            ))}
          </fieldset>
        </div>
      )}
    </div>
  );
}
