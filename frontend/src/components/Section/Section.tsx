/**
 * components/Section/Section.tsx
 * A titled page section (Work, Stack): a numbered mono eyebrow ("01 / Projects I built"), the big heading,
 * then the content.
 * Server Component: it renders to plain HTML and sends no JavaScript of its own.
 * Used by: app/page.tsx.
 */
import type { ReactNode } from 'react';
import styles from './Section.module.css';

type SectionProps = {
  /** Also the anchor: id="work" makes the header link #work scroll here. */
  id: string;
  /** Two-digit order shown in the eyebrow, e.g. "01". */
  number: string;
  /** Plain-words line next to the number, e.g. "Projects I built". */
  kicker: string;
  heading: string;
  children: ReactNode;
};

export function Section({ id, number, kicker, heading, children }: SectionProps) {
  const headingId = `${id}-heading`;
  return (
    // aria-labelledby names the region after its heading for screen-reader navigation.
    <section id={id} aria-labelledby={headingId} className={styles.section}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.head}>
          <p className={styles.eyebrow}>
            <span className={styles.number}>{number}</span> / {kicker}
          </p>
          <h2 id={headingId} className={styles.heading}>
            {heading}
          </h2>
        </div>
        {children}
      </div>
    </section>
  );
}
