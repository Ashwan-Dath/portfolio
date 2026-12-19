/**
 * components/Hero/Hero.tsx
 * The first screen: who you are and the page's promise on the left with the request timing chart under it,
 * the guestbook form and the latest notes on the right. The guestbook is the proof, so it sits in the hero
 * instead of lower down the page. The copy is passed into Guestbook, which owns the two-column layout (the
 * chart's state lives there).
 * Behind everything: the drafting grid, a glow that follows the pointer (PointerGlow, reused from the Lab) and
 * the HeroBackdrop, one of the background styles under evaluation (design/variants.ts).
 * Server Component; the guestbook and PointerGlow inside it are client components.
 * Used by: app/page.tsx.
 */
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { PointerGlow } from '@/app/lab/PointerGlow';
import { site } from '@/content/site';
import type { Note } from '@/lib/api-types';
import { Guestbook } from '../Guestbook/Guestbook';
import styles from './Hero.module.css';
import { HeroBackdrop } from './HeroBackdrop';

/** The headline, split into words and letters so each letter can flip in on its own (same as the Lab's). */
const HEADLINE = 'Watch the stack run.';
let letterNumber = 0;
const HEADLINE_WORDS = HEADLINE.split(' ').map((word) => [...word].map((char) => ({ char, i: letterNumber++ })));

type HeroProps = {
  notes: Note[];
  backendAvailable: boolean;
  demo: boolean;
};

export function Hero({ notes, backendAvailable, demo }: HeroProps) {
  return (
    <section id="top" className={styles.hero} aria-labelledby="hero-heading">
      <PointerGlow className={styles.heroInner}>
        <HeroBackdrop />
        <Guestbook
        initialNotes={notes}
        backendAvailable={backendAvailable}
        demo={demo}
        copy={
          <div className={styles.copy}>
            <div className={styles.intro}>
              <p className={styles.eyebrow}>
                {site.name}, {site.role}
              </p>
              {/* Screen readers read the aria-label; the letter spans are only for the animation. */}
              <h1 id="hero-heading" className={styles.title} aria-label={HEADLINE}>
                {HEADLINE_WORDS.map((letters) => (
                  <span key={letters[0]?.i} className={styles.titleWord} aria-hidden="true">
                    {letters.map(({ char, i }) => (
                      <span key={i} className={styles.letter} style={{ '--i': i } as CSSProperties}>
                        {char}
                      </span>
                    ))}
                  </span>
                ))}
              </h1>
              <p className={styles.lede}>
                {/* In demo mode the API is simulated, so the page mustn't claim a running full stack yet. */}
                {demo
                  ? 'A working Next.js app with a simulated API for now. Leave a note and watch it travel through every layer.'
                  : 'This site is a working full-stack app. Leave a note and watch it travel through every layer, browser to database.'}
              </p>
              <div className={styles.ctas}>
                <a className="btn btn-primary" href="#guestbook">
                  Leave a note
                </a>
                <Link className="btn btn-ghost" href="/lab">
                  Visit the UI Lab
                </Link>
              </div>
            </div>
          </div>
        }
        />
      </PointerGlow>
    </section>
  );
}
