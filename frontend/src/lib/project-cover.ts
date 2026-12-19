/**
 * lib/project-cover.ts
 * Every project tile gets a generated cover, so the Work section looks designed even before a project has a
 * screenshot. Two small pure helpers decide what the cover shows:
 * - spacedHue(index): the colour for the n-th project in display order, from a hand-picked palette of eight
 *   well-separated hues, so neighbouring tiles always look different.
 * - coverHue(slug): a fallback colour derived from the slug, for a project that isn't in the display order
 *   (a search result the first page didn't have). Stable: the same slug always gives the same hue.
 * Both skip the blue band around the site's accent (hue 225), so covers never look like buttons.
 * - monogram(title): one or two capital letters from the title, drawn large on the cover.
 * Used by: components/ProjectSearch/ProjectTile.tsx.
 */

/** A tiny, fast string hash (FNV-1a, 32-bit): the same text always gives the same number. */
function hash(text: string): number {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 0x01000193) >>> 0;
  }
  return value;
}

/** The blue band to skip: 40 degrees around the ultramarine accent (hue 225). */
const BLUE_START = 205;
const BLUE_WIDTH = 40;

/** Opens the blue band back up: a hue on the shortened wheel (0 to 319) becomes a real hue that skips it. */
function skipBlue(hue: number): number {
  return hue >= BLUE_START ? hue + BLUE_WIDTH : hue;
}

/** Eight hues at least 30 degrees apart and clear of the blue band: orange, teal, magenta, yellow, cyan, pink,
    green, purple. Projects past the eighth start the cycle again. */
const COVER_HUES = [20, 160, 300, 60, 190, 340, 100, 270] as const;

/** The cover's hue for the project shown at `index` (0 = first). */
export function spacedHue(index: number): number {
  return COVER_HUES[Math.abs(index) % COVER_HUES.length] ?? 20;
}

/** The cover's hue (0 to 359) for a project slug: any hue except the blue band. */
export function coverHue(slug: string): number {
  return skipBlue(hash(slug) % (360 - BLUE_WIDTH));
}

/**
 * Up to two capital letters for the cover: the first character of each of the first two words that start
 * with a letter or digit. "This portfolio" gives "TP", "S3" gives "S", "payments-api" gives "P". A title with
 * nothing usable gives "?", so the cover is never blank.
 */
export function monogram(title: string): string {
  const letters = title
    .split(/[\s-]+/)
    .map((word) => word.charAt(0))
    .filter((char) => /[\p{L}\p{N}]/u.test(char))
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return letters || '?';
}
