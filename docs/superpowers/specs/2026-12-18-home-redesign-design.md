# Home page redesign: "Signal"

Date: 2026-12-18. Status: proposed, awaiting approval.

## Intent and why

The home page is what recruiters land on, and today it reads like a settings page: one navy, one box style, one
text size, no focal point, no motion. The Work section is a text list with chips; the Stack section is a CV in
three columns; the hero's biggest element (the timing chart) is empty dashes until someone sends a note. All of
the site's energy lives on `/lab`. The redesign brings that energy home, disciplined, so a recruiter's first
screen says "this person builds things that move" without them scrolling to the Lab.

## Goals

- A clear visual hierarchy on every screen: one thing to look at first.
- Work and Stack become things to look at and touch, not lists to read.
- Motion everywhere it helps (entrances, pointer response, scroll-driven drawing), nowhere it hurts.
- Keep the Blueprint identity: wide Archivo capitals, mono labels, 2 px corners, drafting grid, the orange /
  teal / yellow / ultramarine accents already used by the robot and the Lab.
- Works in both themes (the new Light / Dark switch) and with reduced motion.

## Non-goals

- No new backend fields (project screenshots) in this round: tiles carry themselves with generated covers.
  Adding an optional `imageUrl` later is a follow-up (DB column, seed field, API guard, tile uses it when set).
- No change to how the guestbook, search or chat work.
- No new pages, no CMS, no animation or UI libraries.

## Anti-goals

- Looking like a SaaS landing page (glass cards, gradient borders, rounded everything).
- Motion that competes with reading: nothing loops in the reading areas; only covers and backgrounds move idly.
- Anything that makes the page slower to first paint: Server Components stay Server Components; the only new
  client code is pointer tilt (already exists) and the search that already exists.

## Constraints

- Plain CSS Modules + design tokens; scroll-driven animation only inside `@supports (animation-timeline: view())`
  and `prefers-reduced-motion: no-preference`, with a complete static layout underneath.
- Transform and opacity only (plus the registered custom properties already in use).
- No em dashes in copy. Everything commented so the owner can follow it.
- Data shapes stay as they are: `Project { slug, title, summary, tech, repoUrl, liveUrl, year }`, `STACK_SKILLS`.

## Approaches considered

1. **Signal (chosen).** The Lab's language brought home: luminous covers, a drawn skill map, letter-by-letter
   headline, pointer tilt, scroll reveals. Distinctive, consistent with the Lab, animation-forward. Risk: busy
   if undisciplined, so idle motion is limited to covers and the hero background.
2. **Editorial.** Magazine layout, huge numbered entries, typographic covers. Calm and premium, but little
   motion and little "wow", which is what the owner asked for.
3. **Bento product-site.** Glassy rounded cards, glowing borders, metric tiles, brand logos. Current and
   popular, but generic, and it drops the drawing identity and the 2 px corners used everywhere else.

## The design

### Section headers (Work, Stack)

- Mono eyebrow with a number: `01 / Work`, `02 / Stack`; title in wide capitals, larger than today
  (clamp 2.2rem to 3.4rem); the Lab's clip-path wipe as it enters.
- A thin rule under the header; the section body starts on the drafting grid faintly visible in the background.

### Work: project tiles

Layout: a grid. The first project (display order 1) is the feature tile and spans two columns on desktop; the
rest are single tiles; one column under 700 px. Search stays above the grid (same hook, same behaviour); the
result count sits in the header row; the empty state is a dashed tile with the message.

Each tile:

- **Cover** (top, about 16:9 on single tiles, wider on the feature tile): a gradient in a colour derived from the
  project's slug (a small deterministic hash to a hue, so every project gets its own stable colour without any
  data), a faint blueprint grid over it, a large monogram (initials of the first two words of the title) in wide
  Archivo at low opacity, and the tech names as a slow marquee along the cover's bottom edge (CSS keyframes,
  pauses on hover, static under reduced motion). The year sits in the top-right corner as a stamp in mono.
- **Body**: title, summary, chips (as today), links "Live site" and "Code" (as today).
- **Motion**: rises in on scroll (view-timeline reveal, as the Lab cards); tilts toward the pointer with a
  spotlight (reuse `PointerGlow` and the Lab card CSS); hover lifts the cover slightly and speeds the marquee.
- The whole tile is not one link (the body has two links); the title links to `liveUrl ?? repoUrl` when present.

Helper: `lib/project-cover.ts` with `coverHue(slug)` and `monogram(title)`, unit-tested.

### Stack: skill map

Desktop (861 px and up): an SVG map rendered on the server. Three clusters (Front end, Back end, Cloud and
delivery) laid out left to right; each skill is a node (glowing dot + label) placed on a fixed grid in the
cluster; thin wires join the skills that hand off to each other in this site:
`React -> Next.js -> Node.js -> Express -> PostgreSQL`, `Next.js -> Vercel`, `Express -> GCP Cloud Run`,
`GitHub Actions -> Vercel` and `-> GCP Cloud Run`, `HTML/CSS/JS+TS -> React`.

- Nodes are links (`<a href={skill.href}>`), so keyboard users reach every skill and the proof.
- Hover or focus on a node: it brightens, its wires light in the cluster colour, and a blurb appears beside it
  with the proof line (same technique as the Lab board's hover blurbs). Demo mode keeps the "Arrives with the
  API" tag for skills that need the API.
- Scroll-driven: wires draw themselves and nodes pop in, cluster by cluster, as the section enters
  (`pathLength="1"` + `stroke-dashoffset`, as the Lab board). Static board when unsupported or reduced motion.
- Cluster colours: teal (front end), orange (back end), yellow (cloud), as on the Lab board.

Under 861 px: the same data as grouped pill buttons; tapping (or focusing) one reveals its proof line beneath it.
No SVG on phones.

"Also worked with: Java, MySQL, AWS" stays as a quiet line under the map.

### Hero polish

- Headline "Watch the stack run." flips in letter by letter (the Lab's `flip-in`).
- Background: a faint drafting grid that drifts very slowly (one keyframe, 40 s loop, transform only) and a soft
  radial glow behind the headline. Hidden under reduced motion; the grid is subtler in light mode.
- The timing chart's idle state shows a ghost of a real measured run (the 613 ms run already on the Lab page)
  at low opacity with the caption "A real run, measured: 613 ms. Send a note to run your own." The live run
  replaces it the moment a note is sent. `RequestJourney` gains a `ghost` look for this state; no logic changes.
- Form card and notes card unchanged.

### Both themes

Covers and the skill map use their own accent colours over the token surfaces; chip and stamp text on covers
uses a fixed dark ink on the light gradient band so contrast holds in both themes.

## Build order (three rounds, each shippable)

1. Work tiles + section headers (most visible change; includes the cover helper and its test).
2. Stack skill map + phone list.
3. Hero polish (headline, background, ghost run).

## Left to the builder

Exact hue mapping and gradient stops per slug, marquee speed, node coordinates and wire routing on the map,
reveal ranges, and the mobile grid breakpoints. Each round ends with tsc, eslint and the usual class/keyframe
checks; the owner views it in the browser.
