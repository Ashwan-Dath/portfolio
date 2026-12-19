/**
 * components/StackSection/SkillMap.tsx
 * The Stack section's skill map: one SVG with the eleven skills as glowing dots in three clusters (front end,
 * back end, cloud and delivery), joined by wires along the path a request takes through this site. Every dot is
 * a link to the skill's proof. Hovering or focusing a dot lights up its wires and shows the proof line beside it.
 * As the map scrolls into view, the wires draw themselves and the dots pop in, cluster by cluster (CSS only, see
 * skill-map.module.css); browsers without scroll-driven animation, and visitors who prefer reduced motion, get
 * the finished map.
 * Where each dot sits (NODE_POSITIONS) and which dots are joined (WIRES) are plain tables below. The skills
 * themselves come from StackSection.tsx, so there is one list to edit; skill-map.test.ts checks the two stay in step.
 * Server Component (no JavaScript runs in the browser for this).
 * Used by: components/StackSection/StackSection.tsx (wide screens; phones get the pill list instead).
 */
import type { CSSProperties } from 'react';
import { GROUP_COLOUR, GROUPS, linkProps, STACK_SKILLS, type StackGroup } from './StackSection';
import styles from './skill-map.module.css';

type Point = { x: number; y: number };

/** Where each skill's dot sits in the picture (viewBox units, 1200 wide by 420 tall). */
export const NODE_POSITIONS: Record<string, Point> = {
  // Front end: the three languages stack on the left and feed React, which hands on to Next.js.
  HTML: { x: 110, y: 120 },
  CSS: { x: 110, y: 225 },
  'JavaScript and TypeScript': { x: 110, y: 335 },
  React: { x: 240, y: 225 },
  'Next.js': { x: 360, y: 225 },
  // Back end: the request's path carries straight on along the middle row.
  'Node.js': { x: 500, y: 225 },
  Express: { x: 600, y: 225 },
  PostgreSQL: { x: 700, y: 225 },
  // Cloud and delivery: the two hosts above and below, GitHub Actions on the far right deploying both.
  Vercel: { x: 980, y: 120 },
  'GCP Cloud Run': { x: 980, y: 335 },
  'GitHub Actions': { x: 1100, y: 225 },
};

/** The wires, as [from, to] skill names: which skill hands off to which in this site. */
export const WIRES: ReadonlyArray<[string, string]> = [
  ['HTML', 'React'],
  ['CSS', 'React'],
  ['JavaScript and TypeScript', 'React'],
  ['React', 'Next.js'],
  ['Next.js', 'Node.js'],
  ['Node.js', 'Express'],
  ['Express', 'PostgreSQL'],
  ['Next.js', 'Vercel'],
  ['Express', 'GCP Cloud Run'],
  ['GitHub Actions', 'Vercel'],
  ['GitHub Actions', 'GCP Cloud Run'],
];

/**
 * Per cluster: where its title starts, and the slice of the scroll it draws in. The map draws left to right, so
 * each cluster starts and finishes a little later than the one before ("entry 5%" is 5% of the way into the
 * screen, "cover 30%" is 30% of the way across it; see skill-map.module.css).
 */
const CLUSTERS: Record<StackGroup, { titleX: number; range: string }> = {
  'Front end': { titleX: 103, range: 'entry 5% cover 30%' },
  'Back end': { titleX: 493, range: 'entry 15% cover 40%' },
  'Cloud and delivery': { titleX: 973, range: 'entry 25% cover 50%' },
};

const BOARD_WIDTH = 1200;
/** Dot radius. Wires stop just short of the dot's edge, so a lit wire never runs across a dot. */
const DOT_RADIUS = 7;
/** Longest line in a hover blurb; SVG text doesn't wrap by itself, so the proof is split by hand (see wrap). */
const TIP_WIDTH = 44;
const API_TAG = 'Arrives with the API';

/** The cluster's colour and scroll slice, as CSS variables the stylesheet reads (--tier and --range). */
function clusterStyle(group: StackGroup): CSSProperties {
  return { '--tier': GROUP_COLOUR[group], '--range': CLUSTERS[group].range } as CSSProperties;
}

/** A skill's dot position. The test guarantees every skill has one; the fallback only satisfies TypeScript. */
const at = (name: string): Point => NODE_POSITIONS[name] ?? { x: 0, y: 0 };

/**
 * A wire from one dot's edge to the other's: it leaves sideways, bends within 70 units, then runs level into its
 * target (one cubic curve). Dots on the same row get a straight line. The element sets pathLength={1}, so the
 * CSS can draw the wire from 0 to 1 with stroke-dashoffset, however long it is.
 */
function wirePath(from: Point, to: Point): string {
  const dir = Math.sign(to.x - from.x);
  const x1 = from.x + dir * (DOT_RADIUS + 2);
  const x2 = to.x - dir * (DOT_RADIUS + 2);
  const bend = dir * Math.min(70, Math.abs(x2 - x1) / 2);
  return `M ${x1} ${from.y} C ${x1 + bend} ${from.y}, ${x1 + bend} ${to.y}, ${x2} ${to.y}`;
}

/**
 * Breaks a proof line into the fewest lines that fit TIP_WIDTH, then evens them out (the shortest width that
 * still needs no extra line), so a blurb never ends with a lone word on its own line.
 */
function wrap(text: string): string[] {
  const greedy = (width: number): string[] => {
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(' ')) {
      const longer = line ? `${line} ${word}` : word;
      if (longer.length > width && line) {
        lines.push(line);
        line = word;
      } else {
        line = longer;
      }
    }
    if (line) lines.push(line);
    return lines;
  };
  const fewest = greedy(TIP_WIDTH).length;
  for (let width = Math.ceil(text.length / fewest); width < TIP_WIDTH; width++) {
    const lines = greedy(width);
    if (lines.length <= fewest) return lines;
  }
  return greedy(TIP_WIDTH);
}

/**
 * The hover blurb's box: centred over the dot, kept inside the picture, sitting just above the dot. Width comes
 * from the longest line (mono text is about 7.3 units per character at 12px), height from the line count.
 */
function tipGeometry(dot: Point, lines: string[]): { x: number; y: number; w: number; h: number } {
  const w = Math.max(...lines.map((line) => line.length)) * 7.3 + 26;
  const h = 16 + lines.length * 17;
  const x = Math.min(Math.max(dot.x - w / 2, 8), BOARD_WIDTH - 8 - w);
  return { x, y: dot.y - DOT_RADIUS - 8 - h, w, h };
}

export function SkillMap({ demo }: { demo: boolean }) {
  // Built here, not at module level: this file and StackSection.tsx import each other, and STACK_SKILLS only
  // exists once both have finished loading.
  const skillByName = new Map(STACK_SKILLS.map((skill) => [skill.name, skill]));
  const groupOf = (name: string, fallback: StackGroup) => skillByName.get(name)?.group ?? fallback;

  return (
    // The wrapper carries the scroll timeline the dots and wires animate on (see skill-map.module.css).
    <div className={styles.map}>
      <svg className={styles.board} viewBox={`0 0 ${BOARD_WIDTH} 420`} role="img" aria-labelledby="skill-map-title skill-map-desc">
        <title id="skill-map-title">Skill map</title>
        <desc id="skill-map-desc">
          Skills drawn as a wiring diagram. Front end: HTML, CSS and JavaScript with TypeScript feed React, then
          Next.js. Back end: Next.js calls Node.js, Express and PostgreSQL. Cloud and delivery: Next.js runs on
          Vercel, Express on GCP Cloud Run, and GitHub Actions deploys both. Each skill links to its proof.
        </desc>

        {/* Cluster titles, in the cluster's colour. */}
        {GROUPS.map((group) => (
          <text key={group} className={styles.title} x={CLUSTERS[group].titleX} y="56" style={clusterStyle(group)}>
            {group}
          </text>
        ))}

        {/* The wires, under the dots: dim, in the colour of the cluster they lead to, drawn during that cluster's
            slice of the scroll. */}
        {WIRES.map(([from, to], index) => (
          <path
            key={`${from}>${to}`}
            id={`skill-wire-${index}`}
            d={wirePath(at(from), at(to))}
            pathLength={1}
            className={styles.wire}
            style={clusterStyle(groupOf(to, 'Front end'))}
          />
        ))}

        {/* Packets: a small light travelling along every wire, forever (SVG's own animateMotion follows the
            path). Hidden for visitors who prefer reduced motion, and faded in with the last cluster on scroll. */}
        <g className={styles.packets}>
          {WIRES.map(([from, to], index) => (
            <circle key={`packet-${from}>${to}`} r="3.5" className={styles.packet} style={clusterStyle(groupOf(to, 'Front end'))}>
              <animateMotion dur="3.2s" begin={`${(index * 0.4).toFixed(1)}s`} repeatCount="indefinite">
                <mpath href={`#skill-wire-${index}`} />
              </animateMotion>
            </circle>
          ))}
        </g>

        {/* The dots. Each group holds bright copies of the node's own wires (shown while it is hovered or focused),
            the link with the dot and its label, and the hidden blurb. The blurb sits outside the link, so the
            keyboard focus ring hugs the dot and label instead of the whole blurb area. */}
        {STACK_SKILLS.map((skill) => {
          const dot = at(skill.name);
          const lines = wrap(skill.proof);
          const tagged = demo && skill.requiresApi;
          const tip = tipGeometry(dot, tagged ? [...lines, API_TAG] : lines);
          return (
            <g key={skill.name} className={styles.node} style={clusterStyle(skill.group)}>
              {WIRES.filter(([from, to]) => from === skill.name || to === skill.name).map(([from, to]) => (
                <path
                  key={`${from}>${to}`}
                  d={wirePath(at(from), at(to))}
                  className={styles.lit}
                  style={clusterStyle(groupOf(to, skill.group))}
                />
              ))}
              <a href={skill.href} className={styles.link} {...linkProps(skill.href)}>
                <circle className={styles.dot} cx={dot.x} cy={dot.y} r={DOT_RADIUS} />
                <text className={styles.label} x={dot.x} y={dot.y + 24}>
                  {skill.name}
                </text>
              </a>
              <g className={styles.tip} transform={`translate(${tip.x} ${tip.y})`}>
                <rect className={styles.tipBox} width={tip.w} height={tip.h} rx="2" />
                <rect className={styles.tipBar} x="0" y="6" width="3" height={tip.h - 12} rx="1.5" />
                <text className={styles.tipText} x="14" y="21">
                  {lines.map((line, index) => (
                    <tspan key={line} x="14" dy={index === 0 ? 0 : 17}>
                      {line}
                    </tspan>
                  ))}
                  {tagged && (
                    <tspan className={styles.tipTag} x="14" dy="17">
                      {API_TAG}
                    </tspan>
                  )}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
