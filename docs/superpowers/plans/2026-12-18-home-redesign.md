# Home Redesign ("Signal") Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the home page's Work and Stack sections into animated, designed surfaces (project tiles with generated covers, a drawn skill map) and polish the hero, in the site's Blueprint identity, both themes, reduced-motion safe.

**Architecture:** Server Components render everything; the only client code is the existing `PointerGlow` tilt and the existing search hook. Motion is plain CSS (scroll-driven animation behind `@supports`, keyframes, transforms), copied from the patterns already in `app/lab/lab.module.css`, `app/lab/flow.module.css` and `app/lab/ArchitectureFlow.tsx`. Data shapes do not change.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript strict, CSS Modules + tokens in `globals.css`, Vitest (tests written, run by the owner).

**Spec:** `docs/superpowers/specs/2026-12-18-home-redesign-design.md`

## Global Constraints

- No new dependencies. No animation or UI libraries. No Tailwind.
- Scroll-driven animation only inside `@supports (animation-timeline: view())` and `@media (prefers-reduced-motion: no-preference)`; a complete static layout underneath. Only `transform`, `opacity` (and already-registered custom properties) animate.
- Tokens only for surfaces and text: `--bg --surface --fg --muted --line --accent --on-accent --radius`. Accents: teal `#2ec4b6`, orange `#ff6b2c`, yellow `#ffd23f`, blue `#7fa3ff`. Corners `var(--radius)` (2 px) except covers' inner elements.
- Both themes must read (light `#f4f7fb` paper, dark `#0c1526`).
- No em or en dashes anywhere. Every new file starts with the header comment style used across `frontend/src` (what it is, how, used by).
- Do not run `vitest`, `next dev`, `next build`, `prettier` or git commands. Verify with `npx tsc --noEmit -p tsconfig.json`, `npx eslint <files>` and the CSS-module class check (every `styles.x` used exists in the module; every `animation` name has keyframes).
- Existing tests must keep passing by inspection: `Guestbook.test.tsx` expects the idle status text to contain "Send a note to trace its path"; `ProjectSearch` tests (if present) query by role.

## Review Focus

1. A project title with one word or non-letter characters: `monogram()` must still return 1 or 2 uppercase letters, never an empty string (Task 2 test).
2. A slug the hash maps to a hue near the page accent: covers must stay distinguishable from buttons; the hue table avoids 225 +/- 20 degrees (Task 2 test).
3. Light theme: cover text and chips keep 4.5:1 against the gradient band (fixed dark ink `#121a33` on the light band, Task 3 CSS).
4. Keyboard: every skill node is reachable and shows its proof on focus, not only hover (Task 4: `:focus-visible` rule and `<a>` nodes).
5. Reduced motion: nothing moves, nothing is hidden (Tasks 3, 4, 5 each include the static fallback check).

---

### Task 1: Numbered section headers

**Files:**
- Modify: `frontend/src/components/Section/Section.tsx`, `frontend/src/components/Section/Section.module.css`
- Modify: `frontend/src/app/page.tsx` (pass `number` and `kicker`)

**Interfaces:**
- Produces: `Section({ id: string; number: string; kicker: string; heading: string; children })`. Renders `<p class=eyebrow>{number} / {kicker}</p>` above the `<h2>`.

- [ ] Add the two props; page passes `number="01" kicker="Projects I built"` for Work and `number="02" kicker="What I work with"` for Stack.
- [ ] CSS: eyebrow in mono caps (12 px, 0.08em tracking, `--muted`), heading `clamp(2.2rem, 4vw, 3.4rem)` wide caps, a 1 px `--line` rule under the header block; heading gets the Lab's `wipe` clip-path reveal inside the supports/no-preference gate (copy the keyframes).
- [ ] Verify: tsc + eslint on the two files; class check.

### Task 2: Cover helper

**Files:**
- Create: `frontend/src/lib/project-cover.ts`, `frontend/src/lib/project-cover.test.ts`

**Interfaces:**
- Produces: `coverHue(slug: string): number` (0..359, deterministic, never within 20 degrees of 225) and `monogram(title: string): string` (1 or 2 uppercase letters from the first two words that start with a letter or digit; falls back to the first character; never empty).

- [ ] Write the failing tests: same slug same hue; different slugs usually differ (`this-portfolio` vs `sample-payments-api`); hue avoids 205..245; `monogram('This portfolio') === 'TP'`, `monogram('S3') === 'S'`, `monogram('payments-api') === 'P'`, `monogram('') === '?'`.
- [ ] Implement: FNV-1a style string hash, map to one of 12 hue stops that skip the blue band.
- [ ] Verify with the Node spot-check pattern used in this repo (strip types, run asserts) since vitest is not run here.

### Task 3: Project tiles

**Files:**
- Create: `frontend/src/components/ProjectSearch/ProjectTile.tsx`
- Modify: `frontend/src/components/ProjectSearch/ProjectSearch.tsx` (list -> grid of tiles, empty-state tile, count in header row), `ProjectSearch.module.css`

**Interfaces:**
- Consumes: `coverHue`, `monogram` (Task 2); `PointerGlow` from `app/lab/PointerGlow.tsx` (move nothing; import across folders is fine).
- Produces: `ProjectTile({ project: Project; feature: boolean })`.

- [ ] Tile markup: `PointerGlow` wrapper (class `tile`, plus `feature`) > `cover` (style `--hue`) with grid overlay, `monogram`, `stamp` (year), `marquee` (tech names repeated twice for a seamless loop) > `body` with `h3` title (link to `liveUrl ?? repoUrl` when present), summary, chips, links.
- [ ] CSS: cover gradient `linear-gradient(135deg, hsl(var(--hue) 70% 55%), hsl(calc(var(--hue) + 40) 80% 40%))`, light band at the bottom for the marquee with fixed ink `#121a33`; tilt and spotlight copied from `.cardInner` in `lab.module.css`; `reveal` on scroll; marquee keyframes `translateX(0 -> -50%)` 18 s linear infinite, paused on hover is NOT desired (spec says speeds up: 9 s on hover), static under reduced motion.
- [ ] Grid: `repeat(2, minmax(0, 1fr))`, feature tile `grid-column: span 2`; one column under 700 px.
- [ ] Keep the search field, status (`role="status"`) and notice exactly as they are.
- [ ] Verify: tsc, eslint, class check; both themes reasoned (cover text ink fixed).

### Task 4: Skill map

**Files:**
- Create: `frontend/src/components/StackSection/SkillMap.tsx`, `frontend/src/components/StackSection/skill-map.module.css`
- Modify: `frontend/src/components/StackSection/StackSection.tsx` (render `SkillMap` on desktop and the `<details>` list on phones; keep `STACK_SKILLS` as the single data source), `StackSection.module.css`

**Interfaces:**
- Consumes: `STACK_SKILLS`, `StackGroup`, `StackSkill` from `StackSection.tsx`.
- Produces: `SkillMap({ demo: boolean })` server component rendering one SVG (`viewBox="0 0 1200 420"`), nodes as `<a href={skill.href}>` groups, wires as `<path pathLength={1}>`.

- [ ] Layout table in `SkillMap.tsx`: `NODE_POSITIONS: Record<skill name, {x, y}>` (three clusters centred near x = 200, 600, 1000) and `WIRES: [from, to][]` exactly: HTML->React, CSS->React, JavaScript and TypeScript->React, React->Next.js, Next.js->Node.js, Node.js->Express, Express->PostgreSQL, Next.js->Vercel, Express->GCP Cloud Run, GitHub Actions->Vercel, GitHub Actions->GCP Cloud Run.
- [ ] Node: glowing dot (r 7, cluster colour, `filter: drop-shadow`) + label (mono 13 px) + hidden blurb `<g class=tip>` with the proof line (and "Arrives with the API" when `demo && requiresApi`), shown on `:hover` and `:focus-visible` of the `<a>`.
- [ ] Motion: wires `draw` (stroke-dashoffset 1 -> 0) and nodes `snap-in` with `animation-timeline: view()` ranges staggered per cluster (`entry 10% cover 40%` etc.); static otherwise.
- [ ] Phones (< 861 px): hide the SVG, show `<details>` per skill grouped under the three titles, summary styled as a pill in the cluster colour, proof + link inside. "Also worked with" line stays under both.
- [ ] Verify: tsc, eslint, class check, every `STACK_SKILLS` name has a position (add a small test `skill-map.test.ts` asserting that).

### Task 5: Hero polish

**Files:**
- Modify: `frontend/src/lib/journey.ts` (export `EXAMPLE_RUN: JourneyState`, the 613 ms run), `frontend/src/app/lab/page.tsx` (import it instead of the local `MEASURED_RUN`)
- Modify: `frontend/src/components/RequestJourney/RequestJourney.tsx` + `.module.css` (`ghost?: boolean` prop: bars at 35% opacity, summary "A real run, measured: 613 ms. Send a note to trace its path through all five layers.")
- Modify: `frontend/src/components/Guestbook/Guestbook.tsx` (when `journeyView.status === 'idle'` render `<RequestJourney state={EXAMPLE_RUN} ghost />`)
- Modify: `frontend/src/components/Hero/Hero.tsx` + `Hero.module.css` (per-letter headline like the Lab's `HEADLINE_WORDS`, drifting grid pseudo-element 40 s loop, radial glow)

- [ ] Keep `role="status"` text containing "Send a note to trace its path" in the ghost state (Guestbook test).
- [ ] Reduced motion: no letter flip (letters simply visible), no drift.
- [ ] Verify: tsc, eslint, class check.

### Task 6: Integration pass

- [ ] Run tsc + eslint on `src`, the class/keyframe/dash check on all touched modules, remove any dead CSS from the old list/columns.
- [ ] Update README and SETUP "where to edit" rows if file names changed; add the round to `.superpowers/sdd/.../progress.md`.
