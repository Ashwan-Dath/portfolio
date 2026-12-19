/**
 * components/StackSection/StackSection.tsx
 * The Stack section: every skill this site demonstrates, grouped, each with one line of proof and a
 * link to where you can see it (a part of this page, or the file on GitHub). Skills from past work
 * that this site doesn't run (Java, MySQL, AWS) are listed separately, as plain text.
 * The same list (STACK_SKILLS, below) is shown two ways: as the drawn skill map (SkillMap.tsx) on wide
 * screens, and as grouped pills that open to show the proof on phones. Both are in the HTML; the CSS shows
 * one or the other at 860px (the SVG is small, so sending both costs little).
 * Server Component.
 * Used by: app/page.tsx; SkillMap.tsx reads the tables exported from here.
 */
import type { CSSProperties } from 'react';
import { site } from '@/content/site';
import { githubFileUrl } from '@/lib/repo-links';
import { SkillMap } from './SkillMap';
import styles from './StackSection.module.css';

export type StackGroup = 'Front end' | 'Back end' | 'Cloud and delivery';

export type StackSkill = {
  name: string;
  group: StackGroup;
  /** One line saying where the skill shows up in this project. */
  proof: string;
  /** "#section" for a part of this page, or a GitHub link. */
  href: string;
  /** Needs the Express API. In demo mode these are tagged "Arrives with the API". */
  requiresApi: boolean;
};

export const STACK_SKILLS: readonly StackSkill[] = [
  {
    name: 'HTML',
    group: 'Front end',
    proof: 'Semantic landmarks, labelled forms and a skip link on every page.',
    href: githubFileUrl('frontend/src/app/layout.tsx'),
    requiresApi: false,
  },
  {
    name: 'CSS',
    group: 'Front end',
    proof: 'Design tokens, CSS Modules and a light/dark theme, with no CSS framework.',
    href: githubFileUrl('frontend/src/app/globals.css'),
    requiresApi: false,
  },
  {
    name: 'JavaScript and TypeScript',
    group: 'Front end',
    proof: 'Strict TypeScript everywhere, with runtime checks on every API response.',
    href: githubFileUrl('frontend/src/lib/api-guards.ts'),
    requiresApi: false,
  },
  {
    name: 'React',
    group: 'Front end',
    proof: 'The guestbook uses useActionState, useOptimistic and useReducer.',
    href: '#guestbook',
    requiresApi: false,
  },
  {
    name: 'Next.js',
    group: 'Front end',
    proof: 'App Router, Server Components, route handlers and incremental static regeneration.',
    href: githubFileUrl('frontend/src/app/api/guestbook/route.ts'),
    requiresApi: false,
  },
  {
    name: 'Node.js',
    group: 'Back end',
    proof: 'Runs the API server that stores notes and answers searches.',
    href: '#guestbook',
    requiresApi: true,
  },
  {
    name: 'Express',
    group: 'Back end',
    proof: 'A validated JSON API with rate limiting and its own timing measurements.',
    href: '#guestbook',
    requiresApi: true,
  },
  {
    name: 'PostgreSQL',
    group: 'Back end',
    proof: 'Full-text search with ranking and prefix matching over the projects.',
    href: '#work',
    requiresApi: true,
  },
  {
    name: 'GCP Cloud Run',
    group: 'Cloud and delivery',
    proof: 'Hosts the API in a container that scales to zero when nobody is visiting.',
    href: '#guestbook',
    requiresApi: true,
  },
  {
    name: 'Vercel',
    group: 'Cloud and delivery',
    proof: 'Hosts this front end and rebuilds it on every push to GitHub.',
    href: '#top',
    requiresApi: false,
  },
  {
    name: 'GitHub Actions',
    group: 'Cloud and delivery',
    proof: 'Runs the tests and deploys the API on every push.',
    href: `${site.repoUrl}/actions`,
    requiresApi: true,
  },
];

/** The groups in display order, left to right on the map and top to bottom on phones. */
export const GROUPS: readonly StackGroup[] = ['Front end', 'Back end', 'Cloud and delivery'];

/** Each group's colour (the same teal, orange and yellow as the Lab's board), used by the map and the pills. */
export const GROUP_COLOUR: Record<StackGroup, string> = {
  'Front end': '#2ec4b6',
  'Back end': '#ff6b2c',
  'Cloud and delivery': '#ffd23f',
};

/** External links open in a new tab; links to parts of this page don't. */
export function linkProps(href: string) {
  return href.startsWith('#') ? {} : { target: '_blank', rel: 'noreferrer' };
}

export function StackSection({ demo }: { demo: boolean }) {
  return (
    <div className={styles.stack}>
      {/* Wide screens: the drawn map. */}
      <div className={styles.desktop}>
        <SkillMap demo={demo} />
      </div>

      {/* Phones: the same skills as pills; open one to see its proof. --tier gives the pill its group's colour. */}
      <div className={styles.phones}>
        {GROUPS.map((group) => (
          <div key={group} className={styles.group}>
            <h3 className={styles.groupTitle}>{group}</h3>
            <div className={styles.pills}>
              {STACK_SKILLS.filter((skill) => skill.group === group).map((skill) => (
                <details key={skill.name} className={styles.skill} style={{ '--tier': GROUP_COLOUR[group] } as CSSProperties}>
                  <summary className={styles.pill}>{skill.name}</summary>
                  <div className={styles.body}>
                    <p className={styles.proof}>{skill.proof}</p>
                    <a href={skill.href} {...linkProps(skill.href)}>
                      {skill.href.startsWith('#') ? 'See it' : 'Code'}
                    </a>
                    {demo && skill.requiresApi && <span className={styles.tag}>Arrives with the API</span>}
                  </div>
                </details>
              ))}
            </div>
          </div>
        ))}
      </div>

      <p className={styles.also}>Also worked with: {site.alsoWorkedWith.join(', ')}</p>
    </div>
  );
}
