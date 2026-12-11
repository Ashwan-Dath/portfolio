/**
 * lib/tsquery.ts
 * Turns what a visitor types into a PostgreSQL full-text query with prefix matching:
 *   "  React  hooks!! " → "react:* & hooks:*"
 * ":*" means "words starting with", so typing "reac" already finds React; "&" means every word must match.
 * Only letters and digits survive, so the result is always safe to hand to to_tsquery().
 * (websearch_to_tsquery would be simpler but has no prefix matching.)
 * Used by: projects/projects.routes.ts.
 */
export function toPrefixTsQuery(input: string): string | null {
  // Words in any language; at most 8 of them, at most 32 characters each, so a pasted essay stays cheap.
  const words = (input.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).slice(0, 8);
  if (words.length === 0) return null;
  return words.map((word) => `${word.slice(0, 32)}:*`).join(' & ');
}
