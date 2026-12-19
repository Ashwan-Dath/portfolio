/**
 * Tests for SkillMap.tsx: the layout tables stay in step with the skills list, so every skill is drawn on the
 * map and every wire joins two real skills (a renamed skill would otherwise silently fall off the picture).
 */
import { describe, expect, it } from 'vitest';
import { NODE_POSITIONS, WIRES } from './SkillMap';
import { STACK_SKILLS } from './StackSection';

describe('SkillMap layout', () => {
  it('places every skill on the map', () => {
    for (const skill of STACK_SKILLS) {
      expect(NODE_POSITIONS[skill.name], skill.name).toBeDefined();
    }
  });

  it('joins only known skills', () => {
    const names = new Set(STACK_SKILLS.map((skill) => skill.name));
    for (const [from, to] of WIRES) {
      expect(names.has(from), from).toBe(true);
      expect(names.has(to), to).toBe(true);
    }
  });
});
