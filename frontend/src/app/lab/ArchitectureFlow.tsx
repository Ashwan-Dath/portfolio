/**
 * app/lab/ArchitectureFlow.tsx
 * "From the browser to the cloud": one connected architecture, drawn like a circuit board that powers up as
 * you scroll. A request leaves React, reaches Next.js and forks: the classic path to an Express REST API on
 * EC2 and a SQL database, and the serverless path through Cognito, AppSync and Lambda to DynamoDB and S3, all
 * inside an AWS Cloud region.
 * Scrolling moves a glowing request along the wires (CSS offset-path driven by a scroll timeline). The wire
 * lights up behind it, each box lights up when the request arrives, and a caption narrates the step. The
 * scroll slice for each part is handed to the CSS as --a and --b (percentages of the pinned scroll).
 * Without scroll-driven animation (or with reduced motion) the finished board is shown, with small SVG
 * packets flowing along the wires and the steps as a plain numbered list.
 * Server Component (no JavaScript runs in the browser for this).
 * Used by: app/lab/page.tsx.
 */
import type { CSSProperties } from 'react';
import styles from './flow.module.css';

type Tier = 'client' | 'api' | 'data' | 'cloud';

/**
 * A box on the board. x is the left edge, y the vertical centre, w the width (viewBox units). `blurb` is the
 * two-line note shown on hover (SVG text doesn't wrap, so the lines are split by hand).
 */
type FlowNode = {
  id: string;
  name: string;
  sub: string;
  x: number;
  y: number;
  w: number;
  tier: Tier;
  blurb: [string, string];
};

/** A wire from the right side of `from` to the left side of `to`. */
type FlowEdge = { id: string; from: string; to: string; label: string };

/** One step of the story: the wires the request travels, the boxes it reaches, and what to say. */
type Step = { edges: string[]; nodes: string[]; caption: string };

const NODE_HEIGHT = 64;

const NODES: FlowNode[] = [
  {
    id: 'react',
    name: 'React + Redux',
    sub: 'components, app state',
    x: 10,
    y: 330,
    w: 190,
    tier: 'client',
    blurb: ['Draws the interface and keeps app state', 'in Redux; the screen updates at once.'],
  },
  {
    id: 'next',
    name: 'Next.js',
    sub: 'SSR, hosted on Amplify',
    x: 260,
    y: 330,
    w: 200,
    tier: 'client',
    blurb: ['Renders pages on the server and runs the', 'route handlers that call the APIs.'],
  },
  // Classic path (upper row)
  {
    id: 'express',
    name: 'Node.js + Express',
    sub: 'REST API on EC2',
    x: 560,
    y: 190,
    w: 200,
    tier: 'api',
    blurb: ['A REST API in Node.js on an EC2 server:', 'validates input, talks to the database.'],
  },
  {
    id: 'sql',
    name: 'PostgreSQL / MySQL',
    sub: 'SQL, indexes, search',
    x: 820,
    y: 190,
    w: 215,
    tier: 'data',
    blurb: ['Relational tables with indexes and', 'full-text search; PostgreSQL or MySQL.'],
  },
  // Serverless path (lower row; Lambda fans out to DynamoDB above and S3 below)
  {
    id: 'cognito',
    name: 'Cognito',
    sub: 'sign-in, JWT',
    x: 560,
    y: 470,
    w: 130,
    tier: 'cloud',
    blurb: ['Managed sign-in: user pools, passwords,', 'social login; hands out JWT tokens.'],
  },
  {
    id: 'appsync',
    name: 'AppSync',
    sub: 'GraphQL API',
    x: 760,
    y: 470,
    w: 130,
    tier: 'api',
    blurb: ['Managed GraphQL API: checks the JWT,', 'maps each field to a resolver.'],
  },
  {
    id: 'lambda',
    name: 'Lambda',
    sub: 'Node.js functions',
    x: 960,
    y: 470,
    w: 130,
    tier: 'api',
    blurb: ['Node.js functions that run on demand:', 'no servers to manage, billed per call.'],
  },
  {
    id: 'dynamo',
    name: 'DynamoDB',
    sub: 'NoSQL tables',
    x: 1180,
    y: 410,
    w: 150,
    tier: 'data',
    blurb: ['Serverless NoSQL tables: millisecond', 'reads, scales on its own.'],
  },
  {
    id: 's3',
    name: 'S3',
    sub: 'files, images',
    x: 1180,
    y: 530,
    w: 150,
    tier: 'data',
    blurb: ['Object storage for files and images,', 'served straight to the browser.'],
  },
];

const EDGES: FlowEdge[] = [
  { id: 'e1', from: 'react', to: 'next', label: 'fetch' },
  { id: 'e2', from: 'next', to: 'express', label: 'REST' },
  { id: 'e3', from: 'express', to: 'sql', label: 'SQL' },
  { id: 'e4', from: 'next', to: 'cognito', label: 'sign in' },
  { id: 'e5', from: 'cognito', to: 'appsync', label: 'JWT' },
  { id: 'e6', from: 'appsync', to: 'lambda', label: 'resolver' },
  { id: 'e7', from: 'lambda', to: 'dynamo', label: 'query' },
  { id: 'e8', from: 'lambda', to: 's3', label: 'store' },
];

/** The dashed region that marks what runs on AWS. */
const REGION = { x: 236, y: 125, w: 1118, h: 470 };

const STEPS: Step[] = [
  {
    edges: [],
    nodes: ['react'],
    caption: 'You press Send. React updates the screen at once and Redux keeps the app state.',
  },
  {
    edges: ['e1'],
    nodes: ['next'],
    caption: 'The browser calls Next.js: server rendering and route handlers, hosted on AWS Amplify.',
  },
  {
    edges: ['e2'],
    nodes: ['express'],
    caption: 'Classic path: a route handler forwards the request to an Express REST API on an EC2 server.',
  },
  {
    edges: ['e3'],
    nodes: ['sql'],
    caption: 'Express checks the data and runs the query. PostgreSQL or MySQL answers from an indexed table.',
  },
  {
    edges: ['e4'],
    nodes: ['cognito'],
    caption: 'Serverless path: Cognito signs the visitor in and issues a JWT.',
  },
  {
    edges: ['e5'],
    nodes: ['appsync'],
    caption: 'AppSync checks the token and takes the GraphQL query.',
  },
  {
    edges: ['e6'],
    nodes: ['lambda'],
    caption: 'A resolver runs a Lambda function written in Node.js.',
  },
  {
    edges: ['e7', 'e8'],
    nodes: ['dynamo', 's3'],
    caption: 'Lambda reads and writes DynamoDB tables and stores files in S3. The answer travels back the same way.',
  },
];

/** Where the story starts in the pinned scroll, and how much of it each step takes (percent). */
const STEP_START = 3;
const STEP_SPAN = 11.6;

/** The slice of the pinned scroll an item animates in, as CSS variables. */
function range(from: number, to: number): CSSProperties {
  return { '--a': `${from}%`, '--b': `${to}%` } as CSSProperties;
}

/** Each wire draws (and the request travels it) in the first part of its step; its box lights up as it arrives. */
const sliceById = new Map<string, CSSProperties>();
STEPS.forEach((step, index) => {
  const from = STEP_START + index * STEP_SPAN;
  const to = from + STEP_SPAN;
  for (const id of step.edges) sliceById.set(id, range(from, from + 7));
  for (const id of step.nodes) sliceById.set(id, range(step.edges.length ? from + 6 : from, to));
});
const stepSlice = (index: number) => range(STEP_START + index * STEP_SPAN, STEP_START + (index + 1) * STEP_SPAN);
const slice = (id: string) => sliceById.get(id) ?? range(0, 0);

const nodeById = new Map(NODES.map((node) => [node.id, node]));

/**
 * The wire's path and where its label goes. Same row: a straight line, label above the middle. Different rows:
 * a circuit-board elbow (across, down or up, across) with rounded corners, label beside the vertical part.
 */
function edgeGeometry(edge: FlowEdge): {
  d: string;
  labelX: number;
  labelY: number;
  anchor: 'middle' | 'start';
} {
  const from = nodeById.get(edge.from);
  const to = nodeById.get(edge.to);
  if (!from || !to) return { d: '', labelX: 0, labelY: 0, anchor: 'middle' };
  const x1 = from.x + from.w;
  const x2 = to.x;
  if (from.y === to.y) {
    return {
      d: `M ${x1} ${from.y} L ${x2} ${to.y}`,
      labelX: (x1 + x2) / 2,
      labelY: from.y - 10,
      anchor: 'middle',
    };
  }
  const xm = x1 + Math.min(40, (x2 - x1) / 2);
  const r = Math.min(14, Math.abs(to.y - from.y) / 2, x2 - xm);
  const dir = to.y > from.y ? 1 : -1;
  const d = [
    `M ${x1} ${from.y}`,
    `L ${xm - r} ${from.y}`,
    `Q ${xm} ${from.y} ${xm} ${from.y + r * dir}`,
    `L ${xm} ${to.y - r * dir}`,
    `Q ${xm} ${to.y} ${xm + r} ${to.y}`,
    `L ${x2} ${to.y}`,
  ].join(' ');
  return { d, labelX: xm + 8, labelY: (from.y + to.y) / 2, anchor: 'start' };
}

const tierClass = (tier: Tier) => styles[tier] ?? '';

/** Board width in viewBox units (keeps the hover blurbs inside the picture). */
const BOARD_WIDTH = 1370;

/**
 * Where a box's hover blurb goes: centred on the box, above it, or below it for the top row (where "above" is
 * the region's edge). Width comes from the longest line (mono text is about 7.3 units per character).
 */
function tipGeometry(node: FlowNode): {
  x: number;
  y: number;
  w: number;
  h: number;
} {
  const w = Math.max(...node.blurb.map((line) => line.length)) * 7.3 + 26;
  const h = 16 + node.blurb.length * 17;
  const x = Math.min(Math.max(node.x + node.w / 2 - w / 2, 8), BOARD_WIDTH - 8 - w);
  const below = node.y < 250;
  const y = below ? node.y + NODE_HEIGHT / 2 + 10 : node.y - NODE_HEIGHT / 2 - 10 - h;
  return { x, y, w, h };
}

export function ArchitectureFlow({ titleClassName }: { titleClassName: string | undefined }) {
  return (
    <section className={styles.flowSection} aria-labelledby="flow-heading">
      <div className={styles.flowSticky}>
        <div className={`container ${styles.flowHead}`}>
          <h2 id="flow-heading" className={titleClassName}>
            From the browser to the cloud
          </h2>
          <p className={styles.intro}>
            One architecture, end to end: a classic server path and a serverless path on AWS, wired together. Scroll,
            and follow a request through it. Hover a box for what it does.
          </p>
          <ul className={styles.legend} aria-label="Colour key">
            <li className={styles.client}>Front end</li>
            <li className={styles.api}>API and compute</li>
            <li className={styles.data}>Data</li>
            <li className={styles.cloud}>AWS platform</li>
          </ul>
        </div>

        <div
          className={`container ${styles.board}`}
          data-xray-label="SVG, offset-path on a scroll timeline, @property --hl"
        >
          <svg className={styles.diagram} viewBox="0 115 1370 490" role="img" aria-labelledby="flow-title flow-desc">
            <title id="flow-title">Architecture data flow</title>
            <desc id="flow-desc">
              React with Redux calls Next.js, hosted on AWS Amplify. From there the classic path calls a Node.js and
              Express REST API on EC2, which queries PostgreSQL or MySQL. The serverless path signs in with Cognito,
              sends the JWT to an AppSync GraphQL API, whose resolvers run Lambda functions that query DynamoDB and
              store files in S3.
            </desc>

            {/* The AWS region, appearing when the request reaches Next.js. */}
            <g className={`${styles.cloud} ${styles.appear}`} style={slice('next')}>
              <rect className={styles.region} x={REGION.x} y={REGION.y} width={REGION.w} height={REGION.h} rx="14" />
              <text className={styles.regionLabel} x={REGION.x + 16} y={REGION.y + 22}>
                AWS Cloud
              </text>
            </g>
            <text className={`${styles.pathLabel} ${styles.appear}`} style={slice('express')} x="560" y="146">
              Classic server path
            </text>
            <text className={`${styles.pathLabel} ${styles.appear}`} style={slice('cognito')} x="560" y="582">
              Serverless path
            </text>

            {/* Wires: a dim line that is always there, and a bright beam that draws itself (pathLength="1" makes
                the whole line exactly 1 unit long, so the CSS can reveal it from 0 to 1). The beam and the
                request take the colour of the box they lead to. */}
            {EDGES.map((edge) => {
              const { d, labelX, labelY, anchor } = edgeGeometry(edge);
              const target = nodeById.get(edge.to);
              return (
                <g key={edge.id} className={target ? tierClass(target.tier) : ''}>
                  <path id={`flow-${edge.id}`} d={d} className={styles.wire} />
                  <path d={d} pathLength={1} className={styles.beam} style={slice(edge.id)} />
                  <text
                    x={labelX}
                    y={labelY}
                    textAnchor={anchor}
                    className={`${styles.edgeLabel} ${styles.appear}`}
                    style={slice(edge.id)}
                  >
                    {edge.label}
                  </text>
                  {/* The request: a glowing dot that rides the wire during its slice. */}
                  <circle r="6" className={styles.head} style={{ ...slice(edge.id), offsetPath: `path('${d}')` }} />
                </g>
              );
            })}

            {/* Fallback packets for the static board: two per wire, flowing with SVG's own animateMotion. */}
            {EDGES.map((edge, index) => (
              <g key={`packets-${edge.id}`} className={styles.packets}>
                {[0, 0.9].map((offset) => (
                  <circle key={offset} r="4.5" className={styles.packet}>
                    <animateMotion dur="1.8s" begin={`${(index * 0.2 + offset).toFixed(1)}s`} repeatCount="indefinite">
                      <mpath href={`#flow-${edge.id}`} />
                    </animateMotion>
                  </circle>
                ))}
              </g>
            ))}

            {/* The boxes. The strip on the left shows the tier; the pulse ring fires when the request arrives;
                the blurb appears on hover. */}
            {NODES.map((node) => {
              const top = node.y - NODE_HEIGHT / 2;
              const tip = tipGeometry(node);
              return (
                <g
                  key={node.id}
                  className={`${styles.node} ${tierClass(node.tier)} ${styles.appear}`}
                  style={slice(node.id)}
                >
                  <rect className={styles.pulse} x={node.x} y={top} width={node.w} height={NODE_HEIGHT} rx="8" />
                  <rect className={styles.nodeBox} x={node.x} y={top} width={node.w} height={NODE_HEIGHT} rx="8" />
                  <rect className={styles.nodeStripe} x={node.x} y={top} width="6" height={NODE_HEIGHT} rx="3" />
                  <text x={node.x + 22} y={node.y - 5} className={styles.nodeName}>
                    {node.name}
                  </text>
                  <text x={node.x + 22} y={node.y + 18} className={styles.nodeSub}>
                    {node.sub}
                  </text>
                  <g className={styles.tip} transform={`translate(${tip.x} ${tip.y})`}>
                    <rect className={styles.tipBox} width={tip.w} height={tip.h} rx="6" />
                    <rect className={styles.tipBar} x="0" y="6" width="3" height={tip.h - 12} rx="1.5" />
                    <text className={styles.tipText} x="14" y="21">
                      {node.blurb.map((line, index) => (
                        <tspan key={line} x="14" dy={index === 0 ? 0 : 17}>
                          {line}
                        </tspan>
                      ))}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>

        <div className={`container ${styles.flowFoot}`}>
          {/* The story, one caption per step. Pinned, they crossfade in place; otherwise it's a plain list. */}
          <ol className={styles.captions} aria-label="The request, step by step">
            {STEPS.map((step, index) => (
              <li key={step.caption} className={styles.captionItem} style={stepSlice(index)}>
                <span className={styles.captionNo}>{String(index + 1).padStart(2, '0')}</span>
                <span>{step.caption}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
