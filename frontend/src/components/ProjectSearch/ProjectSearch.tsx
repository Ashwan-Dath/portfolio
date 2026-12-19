'use client';

/**
 * components/ProjectSearch/ProjectSearch.tsx
 * The Work section: a search box over your projects and the results as a grid of tiles (ProjectTile.tsx),
 * the first one twice as wide. The first list comes from the server (already in the HTML); typing searches
 * through GET /api/projects, which asks PostgreSQL full-text search (or the sample data in demo mode).
 * Used by: app/page.tsx.
 */
import { useId, useState } from 'react';
import { useProjectSearch, type SearchState } from '@/hooks/useProjectSearch';
import type { Project } from '@/lib/api-types';
import { coverHue, spacedHue } from '@/lib/project-cover';
import styles from './ProjectSearch.module.css';
import { ProjectDialog } from './ProjectDialog';
import { ProjectTile } from './ProjectTile';

type ProjectSearchProps = {
  initialProjects: Project[];
  backendAvailable: boolean;
  demo: boolean;
};

/** The one-line status above the results, also announced to screen readers. */
function statusText(search: SearchState): string {
  const count = search.projects.length;
  const plural = count === 1 ? 'project' : 'projects';
  switch (search.status) {
    case 'idle':
      return `${count} ${plural}.`;
    case 'loading':
      return 'Searching.';
    case 'error':
      return search.error ?? 'Search is unavailable right now.';
    case 'success': {
      if (!search.timings) return `${count} ${plural} found.`;
      const { dbMs, nextTotalMs, simulated } = search.timings;
      const timing = `PostgreSQL answered in ${Math.round(dbMs)} ms (${Math.round(nextTotalMs)} ms on the server).`;
      return `${count} ${plural} found. ${timing}${simulated ? ' Simulated in demo mode.' : ''}`;
    }
  }
}

export function ProjectSearch({ initialProjects, backendAvailable, demo }: ProjectSearchProps) {
  const [query, setQuery] = useState('');
  const inputId = useId();
  const search = useProjectSearch(query, initialProjects);
  const trimmed = query.trim();
  // Cover colours follow the display order, so neighbours differ; a project the first page didn't have
  // (possible in search results) falls back to a colour from its slug. Either way a project keeps its colour.
  const hueBySlug = new Map(initialProjects.map((project, index) => [project.slug, spacedHue(index)]));
  const hueOf = (project: Project) => hueBySlug.get(project.slug) ?? coverHue(project.slug);
  // The project whose dialog is open, if any.
  const [selected, setSelected] = useState<Project | null>(null);

  return (
    <div className={styles.search}>
      <div className={styles.controls}>
        <div className="field">
          <label className="field-label" htmlFor={inputId}>
            Search projects
          </label>
          <input
            id={inputId}
            className="input"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try react or postgres"
            autoComplete="off"
            spellCheck={false}
            maxLength={100}
          />
        </div>
        <p className={styles.status} role="status" aria-live="polite">
          {statusText(search)}
        </p>
      </div>

      {!demo && !backendAvailable && (
        <p className={styles.notice}>The project API is waking up. Search will work in a moment.</p>
      )}

      <ul className={styles.grid} aria-busy={search.status === 'loading'}>
        {search.projects.length === 0 && (
          <li className={styles.emptyTile}>
            {trimmed ? `No projects match “${trimmed}”. Try a technology, like react.` : 'No projects yet.'}
          </li>
        )}
        {search.projects.map((project, index) => (
          <ProjectTile
            key={project.slug}
            project={project}
            hue={hueOf(project)}
            feature={index === 0}
            index={index}
            onOpen={setSelected}
          />
        ))}
      </ul>

      <ProjectDialog project={selected} hue={selected ? hueOf(selected) : 0} onClose={() => setSelected(null)} />
    </div>
  );
}
