'use client';

/**
 * components/RequestJourney/RequestJourney.tsx
 * The timing chart under the guestbook form, drawn like a browser DevTools waterfall: one row per layer,
 * a bar showing how long that layer took, and the milliseconds on the right.
 * When the visitor sends a note the chart grows a stage above the rows that replays the request slowly, in one
 * of three styles under evaluation (design/variants.ts): a metro line the note rides station to station, a
 * pipeline of gates the note drops through, or a console log that types itself out. While the server answers
 * the stage waits; when the real timings arrive it plays, about 1.3 s per layer. Only then do the bars below draw
 * themselves (the numbers count up with them, each bar lands with a flash, the total stamps in). The stage is
 * skipped for reduced motion and for the ghost run.
 * Used by: components/Guestbook.
 */
import type { CSSProperties } from 'react';
import { useDesignVariant, type JourneyVariant } from '@/design/variants';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import type { StageId } from '@/lib/api-types';
import { layoutStages, STAGES, stageName, type JourneyState, type StageLayout } from '@/lib/journey';
import styles from './RequestJourney.module.css';

/** How long the bars take to replay the whole request, in ms. */
const REVEAL_MS = 1400;

/** How long each after-Send animation takes before the bars below start, in ms (matches the CSS keyframes). */
const STAGE_MS: Record<JourneyVariant, number> = { ja: 6500, jb: 6500, jc: 6600, jd: 6500, je: 6500, jf: 8500, jg: 7000, jh: 6500, ji: 5600 };

/** JE's route: five stations on a wave, left to right, in a 400 x 150 picture. Equal curves, so station k sits
    at k/4 of the path and the note's offset-distance can hold there. */
const ROUTE_STATIONS = [40, 120, 200, 280, 360].map((x, k) => ({ x, y: k % 2 === 0 ? 34 : 112 }));
const ROUTE_PATH = ROUTE_STATIONS.slice(1).reduce(
  (d, point, k) => {
    const from = ROUTE_STATIONS[k]!;
    const midX = (from.x + point.x) / 2;
    return `${d} C ${midX} ${from.y} ${midX} ${point.y} ${point.x} ${point.y}`;
  },
  `M ${ROUTE_STATIONS[0]!.x} ${ROUTE_STATIONS[0]!.y}`,
);

/** Layer colours for the gates, top to bottom, the same as the Lab's exploding stack. */
const LAYER_TONES = ['#fff4e4', '#33427a', '#2ec4b6', '#ff6b2c', '#1e4ed0'];

type JourneyStageProps = {
  variant: JourneyVariant;
  phase: 'sending' | 'done';
  layout: StageLayout[] | null;
  totalMs: number | null;
};

/** The slow replay above the chart, in the chosen style. Decorative: the rows below carry the same numbers. */
function JourneyStage({ variant, phase, layout, totalMs }: JourneyStageProps) {
  const ms = (index: number) => (layout?.[index] ? `${layout[index].ms} ms` : '');
  const note = phase === 'sending' ? 'Tracing your note...' : `${STAGES.length} layers, ${totalMs} ms, replayed slowly.`;

  if (variant === 'jb') {
    return (
      <div className={styles.pipe} data-phase={phase} aria-hidden="true">
        <span className={styles.pipeNote}>Your note</span>
        {STAGES.map((stage, k) => (
          <span key={stage.id} className={styles.gate} style={{ '--k': k, '--c': LAYER_TONES[k] } as CSSProperties}>
            <b>{stage.name}</b>
            <span className={styles.gateMs}>{ms(k)}</span>
          </span>
        ))}
        <p className={styles.stageNote}>{note}</p>
      </div>
    );
  }

  if (variant === 'jc') {
    return (
      <div className={styles.log} data-phase={phase} aria-hidden="true">
        {phase === 'sending' ? (
          <p className={styles.logLine} style={{ '--k': 0 } as CSSProperties}>
            <b>&gt; sending</b> your note through the stack
          </p>
        ) : (
          <>
            {STAGES.map((stage, k) => (
              <p key={stage.id} className={styles.logLine} style={{ '--k': k } as CSSProperties}>
                <b>&gt; {stage.name.toLowerCase()}</b> {stage.host.toLowerCase()} <em>{ms(k)}</em>
              </p>
            ))}
            <p className={`${styles.logLine} ${styles.logSum}`} style={{ '--k': STAGES.length } as CSSProperties}>
              done: {STAGES.length} layers in {totalMs} ms
            </p>
          </>
        )}
      </div>
    );
  }

  if (variant === 'jg') {
    return (
      <div className={styles.receipt} data-phase={phase} aria-hidden="true">
        <div className={styles.slot}>
          <i />
        </div>
        <div className={styles.paper}>
          <p className={styles.paperHead}>Request receipt</p>
          <p className={styles.paperSub}>{phase === 'sending' ? 'printing...' : `${STAGES.length} layers, newest note`}</p>
          {STAGES.map((stage, k) => (
            <p key={stage.id} className={styles.paperLine}>
              <span>{stage.name}</span>
              <i />
              <span>{ms(k)}</span>
            </p>
          ))}
          <p className={styles.paperTotal}>
            <span>Total</span>
            <i />
            <span>{totalMs} ms</span>
          </p>
          <p className={styles.paperThanks}>thank you for your note</p>
          {phase === 'done' && <span className={styles.paperStamp}>{totalMs} ms</span>}
        </div>
      </div>
    );
  }

  if (variant === 'jh') {
    const slowest = Math.max(1, ...(layout ?? []).map((stage) => stage.ms));
    return (
      <div className={styles.race} data-phase={phase} aria-hidden="true">
        <p className={styles.raceClock}>{phase === 'done' ? `${totalMs} ms` : '0 ms'}</p>
        <ol className={styles.lanes}>
          {STAGES.map((stage, k) => (
            <li
              key={stage.id}
              className={styles.lane}
              style={{ '--k': k, '--share': layout?.[k] ? layout[k].ms / slowest : 0, '--c': LAYER_TONES[k] } as CSSProperties}
            >
              <span className={styles.laneName}>{stage.name}</span>
              <span className={styles.laneTrack}>
                <i className={styles.laneFill} />
                <i className={styles.laneRunner} />
              </span>
              <span className={styles.metroMs}>{ms(k)}</span>
            </li>
          ))}
        </ol>
        <p className={styles.stageNote}>
          {phase === 'sending' ? 'On your marks...' : "Every lane's length is that layer's share of the time."}
        </p>
      </div>
    );
  }

  if (variant === 'ji') {
    return (
      <div className={styles.dominoes} data-phase={phase} aria-hidden="true">
        <i className={styles.pusher} />
        <ol className={styles.tiles}>
          {STAGES.map((stage, k) => (
            <li key={stage.id} className={styles.tileSlotD} style={{ '--k': k, '--c': LAYER_TONES[k] } as CSSProperties}>
              <span className={styles.metroMs}>{ms(k)}</span>
              <i className={styles.tile} />
              <span className={styles.tileName}>{stage.name}</span>
            </li>
          ))}
        </ol>
        <p className={styles.stageNote}>
          {phase === 'sending' ? 'Lining up the layers...' : `${STAGES.length} layers, ${totalMs} ms, one after another.`}
        </p>
      </div>
    );
  }

  if (variant === 'jd') {
    return (
      <div className={styles.hmetro} data-phase={phase} aria-hidden="true">
        <span className={styles.hmetroDot} />
        <ol className={styles.hmetroList}>
          {STAGES.map((stage, k) => (
            <li key={stage.id} className={styles.hmetroStop} style={{ '--k': k } as CSSProperties}>
              <b>{stage.name}</b>
              <span className={styles.metroMs}>{ms(k)}</span>
            </li>
          ))}
        </ol>
        <p className={styles.stageNote}>{note}</p>
      </div>
    );
  }

  if (variant === 'je') {
    return (
      <div className={styles.route} data-phase={phase} aria-hidden="true">
        <svg className={styles.routeSvg} viewBox="0 0 400 150">
          <path className={styles.routeTrack} d={ROUTE_PATH} />
          <path className={styles.routeFill} d={ROUTE_PATH} pathLength={1} />
          {ROUTE_STATIONS.map((point, k) => (
            <g key={STAGES[k]?.id ?? k} style={{ '--k': k } as CSSProperties}>
              <circle className={styles.routeStopDot} cx={point.x} cy={point.y} r="6" />
              <text className={styles.routeName} x={point.x} y={point.y + (k % 2 === 0 ? -16 : 24)} textAnchor="middle">
                {STAGES[k]?.name}
              </text>
              <text className={styles.routeMs} x={point.x} y={point.y + (k % 2 === 0 ? -30 : 38)} textAnchor="middle">
                {ms(k)}
              </text>
            </g>
          ))}
          <circle className={styles.routeNote} r="7" style={{ offsetPath: `path('${ROUTE_PATH}')` }} />
        </svg>
        <p className={styles.stageNote}>{note}</p>
      </div>
    );
  }

  if (variant === 'jf') {
    return (
      <div className={styles.trip} data-phase={phase} aria-hidden="true">
        <span className={`${styles.tripDot} ${styles.tripRequest}`} />
        <span className={`${styles.tripDot} ${styles.tripResponse}`} />
        <ol className={styles.tripList}>
          {STAGES.map((stage, k) => (
            <li key={stage.id} className={styles.tripStop} style={{ '--k': k } as CSSProperties}>
              <b>{stage.name}</b>
              <span className={styles.metroMs}>{ms(k)}</span>
            </li>
          ))}
        </ol>
        <p className={styles.stageNote}>{phase === 'sending' ? note : `Request down, response back up: ${totalMs} ms in all.`}</p>
      </div>
    );
  }

  return (
    <div className={styles.metro} data-phase={phase} aria-hidden="true">
      <span className={styles.metroDot} />
      <ol className={styles.metroList}>
        {STAGES.map((stage, k) => (
          <li key={stage.id} className={styles.metroStop} style={{ '--k': k } as CSSProperties}>
            <b>{stage.name}</b>
            <span className={styles.metroMs}>{ms(k)}</span>
          </li>
        ))}
      </ol>
      <p className={styles.stageNote}>{note}</p>
    </div>
  );
}

type StageState = 'waiting' | 'active' | 'done' | 'failed';

/** Inline style object that may also carry CSS custom properties such as --start. */
type StageStyle = CSSProperties & Record<`--${string}`, string | number>;

/** How one row should look for the current journey state. */
function stageStateFor(state: JourneyState, id: StageId): StageState {
  switch (state.status) {
    case 'idle':
      return 'waiting';
    case 'sending':
      return 'active';
    case 'done':
      return 'done';
    case 'failed': {
      // Layers before the failure were reached; the failing one is marked; later ones never ran.
      const failedIndex = STAGES.findIndex((stage) => stage.id === state.failedAt);
      const index = STAGES.findIndex((stage) => stage.id === id);
      if (index === failedIndex) return 'failed';
      return index < failedIndex ? 'done' : 'waiting';
    }
  }
}

/** Text in the right-hand column. */
function msLabel(stageState: StageState, timing: StageLayout | undefined): string {
  if (timing) return `${timing.ms} ms`;
  if (stageState === 'failed') return 'failed';
  if (stageState === 'done') return 'ok';
  return '-';
}

/** The sentence under the chart. It is also announced to screen readers when it changes. */
export function summaryText(state: JourneyState, ghost = false): string {
  // A ghost is a past run shown before the visitor's first note, so it must say so and still invite them.
  if (ghost && state.status === 'done') {
    return `A real run, measured: ${state.totalMs} ms. Send a note to trace its path through all five layers.`;
  }
  switch (state.status) {
    case 'idle':
      return 'Send a note to trace its path through all five layers.';
    case 'sending':
      return 'Tracing your note through the stack.';
    case 'done': {
      let text = `Your note passed through ${STAGES.length} layers in ${state.totalMs} ms.`;
      if (state.coldStart) text += ' Cloud Run started up for this request.';
      if (state.simulated) text += ' Demo mode: the API timings are simulated.';
      return text;
    }
    case 'failed':
      return `Stopped at ${stageName(state.failedAt)}. ${state.message}`;
  }
}

type RequestJourneyProps = {
  state: JourneyState;
  /** Draws the chart faded: a past run shown as an example, not the visitor's own (home page, before a note). */
  ghost?: boolean;
};

export function RequestJourney({ state, ghost = false }: RequestJourneyProps) {
  const reduceMotion = usePrefersReducedMotion();
  // With reduced motion the replay time is 0, so every bar appears at once.
  const layout = state.status === 'done' ? layoutStages(state.stages, reduceMotion ? 0 : REVEAL_MS) : null;
  // A new key for each result remounts the rows, so the bars draw again for every note.
  const runKey = layout ? layout.map((stage) => stage.ms).join('-') : state.status;
  // The stage shows for the visitor's own note, while it is in flight and once it has arrived.
  const showStage = !ghost && !reduceMotion && (state.status === 'sending' || state.status === 'done');
  const journeyVariant = useDesignVariant('journey');
  // The bars wait for the stage's replay before they draw.
  const stageMs = showStage && state.status === 'done' ? STAGE_MS[journeyVariant] : 0;

  return (
    <div
      className={styles.journey}
      data-ghost={ghost || undefined}
      data-status={state.status}
      style={{ '--stage-delay': `${stageMs}ms`, '--reveal': `${stageMs + (reduceMotion ? 0 : REVEAL_MS)}ms` } as CSSProperties}
    >
      {showStage && (state.status === 'sending' || state.status === 'done') && (
        <JourneyStage
          variant={journeyVariant}
          phase={state.status}
          layout={layout}
          totalMs={state.status === 'done' ? state.totalMs : null}
        />
      )}
      <div className={styles.head} aria-hidden="true">
        <span>Layer</span>
        <span>Time</span>
        <span>ms</span>
      </div>

      <ol key={runKey} className={styles.stages} aria-label="Request journey">
        {STAGES.map((stage, index) => {
          const stageState = stageStateFor(state, stage.id);
          const timing = layout?.[index];
          // Position and timing for this bar are passed to the CSS as custom properties.
          const style: StageStyle = { '--i': index };
          if (timing) {
            style['--start'] = `${timing.startPct}%`;
            style['--width'] = `${timing.widthPct}%`;
            style['--delay'] = `${timing.delayMs}ms`;
            style['--duration'] = `${timing.durationMs}ms`;
            style['--to'] = timing.ms; // the number the counter counts up to
          }
          return (
            <li key={stage.id} className={styles.stage} data-stage={stage.id} data-state={stageState} style={style}>
              <span className={styles.label}>
                <span className={styles.name}>{stage.name}</span>
                <span className={styles.host}>{stage.host}</span>
              </span>
              <span className={styles.track} aria-hidden="true">
                <span className={styles.bar} />
              </span>
              {/* With a timing, the CSS can replace the text with a counter that counts up as the bar draws. */}
              <span className={timing ? `${styles.ms} ${styles.msLive}` : styles.ms}>
                <span className={styles.msText}>{msLabel(stageState, timing)}</span>
              </span>
              {stage.id === 'express' && state.status === 'done' && state.coldStart && (
                <span className={styles.badge}>Woke from zero</span>
              )}
            </li>
          );
        })}
      </ol>

      <p className={styles.summary} role="status" aria-live="polite">
        {summaryText(state, ghost)}
      </p>
    </div>
  );
}
