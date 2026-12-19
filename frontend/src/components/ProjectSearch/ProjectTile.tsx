/**
 * components/ProjectSearch/ProjectTile.tsx
 * One project as a tile. The top is a generated cover: the project's own colour (see lib/project-cover.ts), a
 * faint drafting grid, a big monogram, the year as a stamp, and its tech names scrolling along the bottom edge.
 * Under it: title, summary, chips and links. Clicking the cover, the title or "Details" opens the project dialog
 * (ProjectDialog.tsx). The tile tilts towards the pointer (PointerGlow writes --px/--py, the CSS does the rest)
 * and rises in as it scrolls into view. No screenshot is needed; one can be added later.
 * Used by: components/ProjectSearch/ProjectSearch.tsx.
 */
import type { CSSProperties } from 'react';
import { PointerGlow } from '@/app/lab/PointerGlow';
import type { Project } from '@/lib/api-types';
import { monogram } from '@/lib/project-cover';
import styles from './ProjectSearch.module.css';

type ProjectTileProps = {
  project: Project;
  /** The cover's colour, 0 to 359 (chosen by ProjectSearch so neighbouring tiles differ). */
  hue: number;
  /** The first tile is twice as wide. */
  feature: boolean;
  /** Place in the list, for the staggered entrance. */
  index: number;
  /** Opens the project dialog. */
  onOpen: (project: Project) => void;
};

export function ProjectTile({ project, hue, feature, index, onOpen }: ProjectTileProps) {
  const open = () => onOpen(project);
  // The names are listed twice, so when the strip has scrolled half its width it looks exactly like the start.
  const marquee = [...project.tech, ...project.tech];

  return (
    <li className={feature ? `${styles.tileSlot} ${styles.featureSlot}` : styles.tileSlot} style={{ '--k': index } as CSSProperties}>
      <PointerGlow className={styles.tile}>
        <article className={styles.tileInner} style={{ '--hue': hue } as CSSProperties}>
          {/* The whole cover is a button; its name says what it opens, since the picture has no text of its own. */}
          <button type="button" className={`${styles.cover} ${styles.coverButton}`} onClick={open} aria-label={`Details of ${project.title}`}>
            <span className={styles.monogram} aria-hidden="true">
              {monogram(project.title)}
            </span>
            <span className={styles.stamp}>{project.year}</span>
            {/* Decorative: the same names are in the chips below, which screen readers get instead. */}
            <div className={styles.marquee} aria-hidden="true">
              <div className={styles.marqueeTrack}>
                {marquee.map((tech, index) => (
                  <span key={`${tech}-${index}`} className={styles.marqueeItem}>
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </button>

          <div className={styles.body}>
            <h3 className={styles.name}>
              <button type="button" className={styles.nameButton} onClick={open}>
                {project.title}
              </button>
            </h3>
            <p className={styles.summary}>{project.summary}</p>
            <ul className={styles.chips} aria-label="Built with">
              {project.tech.map((tech) => (
                <li key={tech}>{tech}</li>
              ))}
            </ul>
            <p className={styles.links}>
              <button type="button" className={styles.detailsButton} onClick={open}>
                Details
              </button>
              {project.liveUrl && (
                <a href={project.liveUrl} target="_blank" rel="noreferrer">
                  Live site
                </a>
              )}
              {project.repoUrl && (
                <a href={project.repoUrl} target="_blank" rel="noreferrer">
                  Code
                </a>
              )}
            </p>
          </div>
        </article>
      </PointerGlow>
    </li>
  );
}
