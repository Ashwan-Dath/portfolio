/**
 * app/lab/page.tsx
 * The UI Lab page (/lab): a showcase of advanced interface techniques, each one live on the page:
 * - a hero with a live space scene on a canvas (SpaceHero.tsx): a black hole, asteroids that orbit, collide and
 *   get swallowed, spaceships that shoot them, and skill chips whose names keep changing, under a headline that
 *   flips in letter by letter,
 * - technique cards that tilt and light up under the pointer,
 * - a pinned scene where the five layers of the stack pull apart in 3D, fan out, and a glowing request drops
 *   through them, layer by layer, as you scroll,
 * - an architecture diagram (React to AWS) that assembles itself, line by line, as you scroll,
 * - counters that count up when they appear,
 * - a gallery that moves sideways as you scroll down, holding live components and a real screenshot.
 * Apart from the canvas, everything is plain CSS (scroll-driven animations, 3D transforms, registered custom
 * properties) plus the small PointerGlow component; no animation library. Browsers without scroll-driven
 * animations get a clean static layout, and visitors who prefer reduced motion get no movement.
 * The page is a "dark room": data-theme="lab" switches the site palette to deep-space colours (globals.css).
 * Server Component: only SpaceHero, PointerGlow and the X-ray toggle run in the browser.
 */
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { Robot3D } from '@/components/ChatWidget/Robot3D';
import { RequestJourney } from '@/components/RequestJourney/RequestJourney';
import { site } from '@/content/site';
import { STAGES, type JourneyState } from '@/lib/journey';
import { XrayToggle } from '@/xray/XrayToggle';
import { ArchitectureFlow } from './ArchitectureFlow';
import styles from './lab.module.css';
import { PointerGlow } from './PointerGlow';
import { SpaceHero } from './SpaceHero';
import timingChart from './timing-chart.png';

export const metadata: Metadata = {
  title: `UI Lab | ${site.name}`,
  description:
    'A black hole on a canvas, scroll-driven animation, CSS 3D objects and pointer-reactive light, built with plain CSS and a little React.',
};

/** The hero headline. Each letter gets its own number, so they flip in one after another. */
const HEADLINE = 'Built to move.';
let letterNumber = 0;
const HEADLINE_WORDS = HEADLINE.split(' ').map((word) => [...word].map((char) => ({ char, i: letterNumber++ })));

/** A real note's trip through the stack, measured on a laptop against the Neon database in Singapore. */
const MEASURED_RUN: JourneyState = {
  status: 'done',
  totalMs: 613,
  coldStart: false,
  simulated: false,
  stages: [
    { id: 'browser', ms: 119 },
    { id: 'nextjs', ms: 2 },
    { id: 'network', ms: 12 },
    { id: 'express', ms: 5 },
    { id: 'postgres', ms: 475 },
  ],
};

/** The technique cards: what each one is, and the CSS that does it. */
const TECHNIQUES = [
  {
    title: 'Canvas physics',
    body: 'The black hole above is a small physics engine: gravity, orbits, collisions and lasers, drawn 60 times a second and paused when off screen.',
    code: 'requestAnimationFrame',
  },
  {
    title: 'Scroll-driven animation',
    body: "Animations tied to the scrollbar. The browser runs them itself, so there's no scroll listener in sight.",
    code: 'animation-timeline: view()',
  },
  {
    title: 'CSS 3D transforms',
    body: 'Real depth from perspective and preserve-3d. The stack and the robot are ordinary elements.',
    code: 'transform-style: preserve-3d',
  },
  {
    title: 'Pointer-reactive light',
    body: 'The tilt and the spotlight follow your mouse through two CSS variables, updated once per frame.',
    code: '--px, --py',
  },
  {
    title: 'Sticky storytelling',
    body: 'A scene stays pinned while you scroll, and plays forward and backward with the scrollbar.',
    code: 'position: sticky',
  },
  {
    title: 'Typed custom properties',
    body: 'Registered properties can animate numbers and lengths, like the counters further down.',
    code: '@property --count',
  },
];

/** Steps told beside the exploding stack, highlighted one after another while it plays. */
const STORY_STEPS = [
  { title: 'It starts in your browser', body: 'React draws the page and sends your note the moment you press Send.' },
  { title: 'Next.js and the network', body: 'A route handler on the server adds a secret key and forwards it to the API.' },
  { title: 'Express and PostgreSQL', body: 'The API checks the note, PostgreSQL stores it, and the answer travels back.' },
];

/** Counters that count up when they scroll into view. All of them are true for this site. */
const STATS = [
  { value: 5, label: 'layers in every request' },
  { value: 12, label: 'moves the robot can perform' },
  { value: 19, label: '3D boxes make up the robot' },
  { value: 0, label: 'animation libraries used' },
];

/** Inline style that hands a number to the CSS as a custom property. */
const cssVars = (vars: Record<string, string | number>) => vars as CSSProperties;

export default function LabPage() {
  return (
    <div className={styles.lab} data-theme="lab">
      {/* Thin bar at the top that fills as you scroll the page. */}
      <div className={styles.progress} aria-hidden="true" />

      {/* ---------- Hero: a live space scene behind the headline ---------- */}
      <SpaceHero>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>UI Lab</p>
          {/* Screen readers read the aria-label; the letter spans are only for the animation. */}
          <h1 className={styles.headline} aria-label={HEADLINE}>
            {HEADLINE_WORDS.map((letters) => (
              <span key={letters[0]?.i} className={styles.headlineWord} aria-hidden="true">
                {letters.map(({ char, i }) => (
                  <span key={i} className={styles.letter} style={cssVars({ '--i': i })}>
                    {char}
                  </span>
                ))}
              </span>
            ))}
          </h1>
          <p className={styles.lede}>
            A black hole, asteroids and spaceships in a physics loop on a canvas, then scroll-driven animation and
            real 3D below. Plain CSS, a little React, no animation library.
          </p>
          <div className={styles.ctas}>
            <a className="btn btn-primary" href="#stack-scene">
              Watch the stack explode
            </a>
            <Link className="btn btn-ghost" href="/">
              Back to the portfolio
            </Link>
          </div>
        </div>
      </SpaceHero>

      {/* ---------- Technique cards ---------- */}
      <section className={styles.section} aria-labelledby="techniques-heading">
        <div className="container">
          <h2 id="techniques-heading" className={styles.sectionTitle}>
            Six techniques, all live on this page
          </h2>
          <div className={styles.bento}>
            {TECHNIQUES.map((technique, index) => (
              <PointerGlow
                key={technique.title}
                className={`${styles.card} ${styles[`card${index + 1}`] ?? ''}`}
                xrayLabel={index === 0 ? 'Revealed by view(), lit by --px and --py' : undefined}
              >
                <div className={styles.cardInner}>
                  <h3 className={styles.cardTitle}>{technique.title}</h3>
                  <p className={styles.cardBody}>{technique.body}</p>
                  <code className={styles.cardCode}>{technique.code}</code>
                </div>
              </PointerGlow>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Exploding stack (pinned while you scroll) ---------- */}
      <section id="stack-scene" className={styles.storySection} aria-labelledby="story-heading">
        <div className={styles.storySticky}>
          <div className={`container ${styles.storyGrid}`}>
            <div className={styles.storyCopy}>
              <h2 id="story-heading" className={styles.sectionTitle}>
                One request, five layers
              </h2>
              <ol className={styles.steps}>
                {STORY_STEPS.map((step, index) => (
                  <li key={step.title} className={styles.step} style={cssVars({ '--i': index })}>
                    <span className={styles.stepTitle}>{step.title}</span>
                    <span className={styles.stepBody}>{step.body}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className={styles.isoScene} data-xray-label="Scroll-driven 3D: view-timeline + @property --gap/--fan/--orb">
              <div className={styles.isoStack}>
                {STAGES.map((stage, index) => (
                  <div key={stage.id} className={styles.plate} style={cssVars({ '--i': STAGES.length - 1 - index })}>
                    <span className={styles.plateName}>{stage.name}</span>
                    <span className={styles.plateHost}>{stage.host}</span>
                  </div>
                ))}
                {/* The request: drops from the browser layer to the database as the scene plays. */}
                <div className={styles.orb} aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Architecture diagram that connects itself as you scroll ---------- */}
      <ArchitectureFlow titleClassName={styles.sectionTitle} />

      {/* ---------- Counters ---------- */}
      <section className={styles.section} aria-label="This site in numbers">
        <div className={`container ${styles.stats}`} data-xray-label="Counters: @property + counter() + view()">
          {STATS.map((stat) => (
            <div key={stat.label} className={styles.stat} aria-label={`${stat.value} ${stat.label}`}>
              {/* The real number is in the HTML; the animated counter replaces it only where supported. */}
              <span className={styles.statValue} style={cssVars({ '--to': stat.value })} aria-hidden="true">
                <span className={styles.statText}>{stat.value}</span>
              </span>
              <span className={styles.statLabel} aria-hidden="true">
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Sideways gallery (moves left as you scroll down) ---------- */}
      <section className={styles.gallerySection} aria-labelledby="gallery-heading">
        <div className={styles.gallerySticky}>
          <div className="container">
            <h2 id="gallery-heading" className={styles.sectionTitle}>
              Up close
            </h2>
          </div>
          <div className={styles.galleryViewport} data-xray-label="Scroll-driven horizontal track">
            <div className={styles.galleryTrack}>
              <figure className={styles.galleryCard}>
                <div className={styles.galleryMedia}>
                  <RequestJourney state={MEASURED_RUN} />
                </div>
                <figcaption className={styles.caption}>
                  A real note, measured: 613 ms from a laptop to the database in Singapore. The live component, not a
                  picture.
                </figcaption>
              </figure>

              <figure className={styles.galleryCard}>
                <div className={`${styles.galleryMedia} ${styles.robotStage}`}>
                  <div className={styles.robotScale}>
                    <Robot3D phase="idle" moving={false} facing="front" talking={false} pointAngle={null} act="dance" />
                  </div>
                </div>
                <figcaption className={styles.caption}>
                  The assistant robot: 19 boxes, real joints, a walk cycle and twelve moves. All CSS.
                </figcaption>
              </figure>

              <figure className={styles.galleryCard}>
                <div className={styles.galleryMedia}>
                  <Image
                    src={timingChart}
                    alt="The request timing chart after sending a note: Browser 119 ms, Next.js 2 ms, Network 12 ms, Express 5 ms, PostgreSQL 475 ms."
                    className={styles.shot}
                    placeholder="blur"
                    sizes="(max-width: 700px) 85vw, 620px"
                  />
                </div>
                <figcaption className={styles.caption}>Screenshot of that same run, taken from the home page.</figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Closing ---------- */}
      <section className={styles.closing} aria-labelledby="closing-heading">
        <div className={`container ${styles.closingInner}`}>
          <h2 id="closing-heading" className={styles.sectionTitle}>
            See how it&apos;s built
          </h2>
          <p className={styles.lede}>Switch on X-ray and every part of this page names the technique behind it.</p>
          <div className={styles.ctas}>
            <XrayToggle variant="cta" />
            <Link className="btn btn-ghost" href="/">
              Back to the portfolio
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
