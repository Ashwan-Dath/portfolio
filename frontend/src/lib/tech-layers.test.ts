/**
 * Tests for lib/tech-layers.ts: known names land in the right layer, unknown ones are kept under Tools, and
 * the groups come out in request order without empty layers.
 */
import { describe, expect, it } from 'vitest';
import { groupByLayer, layerOf } from './tech-layers';

describe('layerOf', () => {
  it('knows the stack this site runs on, whatever the casing', () => {
    expect(layerOf('Next.js')).toBe('Front end');
    expect(layerOf('express')).toBe('Back end');
    expect(layerOf('PostgreSQL')).toBe('Data');
    expect(layerOf('Cloud Run')).toBe('Cloud');
  });

  // Proves an unknown technology is never dropped from the dialog.
  it('puts unknown names under Tools', () => {
    expect(layerOf('Figma')).toBe('Tools');
  });
});

describe('groupByLayer', () => {
  it('groups in request order and skips empty layers', () => {
    expect(groupByLayer(['Next.js', 'React', 'TypeScript', 'Node.js', 'Express', 'PostgreSQL', 'Cloud Run'])).toEqual([
      { layer: 'Front end', items: ['Next.js', 'React', 'TypeScript'] },
      { layer: 'Back end', items: ['Node.js', 'Express'] },
      { layer: 'Data', items: ['PostgreSQL'] },
      { layer: 'Cloud', items: ['Cloud Run'] },
    ]);
    expect(groupByLayer(['Java', 'Spring Boot', 'AWS'])).toEqual([
      { layer: 'Back end', items: ['Java', 'Spring Boot'] },
      { layer: 'Cloud', items: ['AWS'] },
    ]);
  });

  it('returns nothing for a project with no technologies', () => {
    expect(groupByLayer([])).toEqual([]);
  });
});
