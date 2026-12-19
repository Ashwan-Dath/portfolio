'use client';

/**
 * components/ProjectSearch/ProjectDialog.tsx
 * The project details, opened by clicking a tile. A cover band on top, then two columns: the words on the left
 * (title, summary, technologies, links) and, on the right, the project's stack as a 3D scene: one plate per
 * layer (lib/tech-layers.ts sorts the technologies into front end, back end, data, cloud), stacked like the
 * Lab's "One request, five layers" scene. The plates assemble from the bottom up when the dialog opens, the
 * stack sways slowly, and a glowing request keeps dropping from the top plate to the bottom one, lighting each
 * plate as it passes. On phones the columns stack.
 * A native <dialog>: Esc, the close button and a click on the dark backdrop close it; focus stays inside while it
 * is open; the page behind cannot be scrolled or clicked.
 * Used by: components/ProjectSearch/ProjectSearch.tsx.
 */
import { useEffect, useRef, type CSSProperties, type MouseEvent } from 'react';
import type { Project } from '@/lib/api-types';
import { monogram } from '@/lib/project-cover';
import { groupByLayer, type Layer } from '@/lib/tech-layers';
import styles from './ProjectSearch.module.css';

/** Layer colours, the same as the Lab's architecture board and the skill map. */
const LAYER_COLOUR: Record<Layer, string> = {
  'Front end': '#2ec4b6',
  'Back end': '#ff6b2c',
  Data: '#7fa3ff',
  Cloud: '#ffd23f',
  Tools: '#b7bfd1',
};

type ProjectDialogProps = {
  /** The project to show, or null when the dialog is closed. */
  project: Project | null;
  /** The project's cover colour, so the dialog matches its tile. */
  hue: number;
  /** Called when the dialog has closed (Esc, the button or the backdrop). */
  onClose: () => void;
};

export function ProjectDialog({ project, hue, onClose }: ProjectDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  // Open as a modal whenever a project is chosen. Closing goes through dialog.close(), which fires the native
  // close event, which calls onClose, so every way of closing ends in the same place.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (project && !dialog.open) dialog.showModal();
    if (!project && dialog.open) dialog.close();
  }, [project]);

  /** A click on the backdrop (the dialog element itself, outside its content) closes it. */
  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) event.currentTarget.close();
  }

  const layers = project ? groupByLayer(project.tech) : [];

  return (
    <dialog ref={ref} className={styles.dialog} onClose={onClose} onClick={handleBackdropClick} aria-labelledby="project-dialog-title">
      {project && (
        // Keyed by slug: a different project remounts the content, so its animations play again from the start.
        <div key={project.slug} className={styles.dialogInner} style={{ '--hue': hue } as CSSProperties}>
          <div className={styles.dialogCover}>
            <span className={styles.monogram} aria-hidden="true">
              {monogram(project.title)}
            </span>
            <span className={styles.stamp}>{project.year}</span>
            <button type="button" className={styles.dialogClose} onClick={() => ref.current?.close()} aria-label="Close">
              <span aria-hidden="true">&times;</span>
            </button>
          </div>

          <div className={styles.dialogColumns}>
            {/* Left: the words. Each block slides in a beat after the previous one (see .dialogText in the CSS). */}
            <div className={styles.dialogText}>
              <h2 id="project-dialog-title" className={styles.dialogTitle}>
                {project.title}
              </h2>
              <p className={styles.dialogSummary}>{project.summary}</p>
              <ul className={styles.chips} aria-label="Built with">
                {project.tech.map((tech) => (
                  <li key={tech}>{tech}</li>
                ))}
              </ul>
              {(project.liveUrl || project.repoUrl) && (
                <p className={styles.dialogLinks}>
                  {project.liveUrl && (
                    <a className="btn btn-primary" href={project.liveUrl} target="_blank" rel="noreferrer">
                      Open the live site
                    </a>
                  )}
                  {project.repoUrl && (
                    <a className="btn btn-ghost" href={project.repoUrl} target="_blank" rel="noreferrer">
                      View the code
                    </a>
                  )}
                </p>
              )}
            </div>

            {/* Right: the stack. --n is the number of plates; --i counts from the bottom plate (0) upwards, so the
                first layer (front end) sits on top, where the request starts. */}
            {layers.length > 0 && (
              <div className={styles.scene} style={{ '--n': layers.length } as CSSProperties}>
                <div className={styles.stack} aria-hidden="true">
                  {layers.map((group, index) => (
                    <div
                      key={group.layer}
                      className={styles.plate}
                      style={{ '--i': layers.length - 1 - index, '--layer': LAYER_COLOUR[group.layer] } as CSSProperties}
                    >
                      <span className={styles.plateLayer}>{group.layer}</span>
                      <span className={styles.plateTech}>{group.items.join(' / ')}</span>
                    </div>
                  ))}
                  <div className={styles.orb} />
                </div>
                <p className={styles.sceneCaption}>
                  {layers.length === 1
                    ? `One layer: ${layers[0]?.layer.toLowerCase()}.`
                    : `A request passes ${layers.length} layers, ${layers[0]?.layer.toLowerCase()} to ${layers[layers.length - 1]?.layer.toLowerCase()}.`}
                </p>
                {/* The same facts in reading order for screen readers; the 3D scene is hidden from them. */}
                <ol className="visually-hidden">
                  {layers.map((group) => (
                    <li key={group.layer}>
                      {group.layer}: {group.items.join(', ')}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
