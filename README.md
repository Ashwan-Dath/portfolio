# Full-stack portfolio

[![Frontend CI](https://github.com/Ashwan-Dath/portfolio/actions/workflows/frontend-ci.yml/badge.svg)](https://github.com/Ashwan-Dath/portfolio/actions/workflows/frontend-ci.yml)

A portfolio that proves full-stack skills by running them. Recruiters see a polished site with a light and dark theme. Leave a guestbook note and a timing chart traces it through every layer: browser, Next.js, network, Express and PostgreSQL. The UI Lab page shows advanced front-end motion, from a canvas physics scene to scroll-driven 3D.

## What's in this repo

```
frontend/   Next.js 16 site (App Router, React 19, TypeScript, CSS Modules). Deployed by Vercel.
backend/    Express API (Node.js, TypeScript) + PostgreSQL on Neon. Runs locally; deploys to Cloud Run at go-live.
docs/       The build plan and design previews.
```

### Demo mode

When `BACKEND_URL` is not set, the site runs in **demo mode**: it uses the sample notes and projects in `frontend/src/content/demo-data.ts`, and the route handlers simulate the API's timings (the page says so wherever those numbers appear). Notes are not saved in demo mode. Set `BACKEND_URL` and `INTERNAL_API_KEY` (see "Run the backend on your laptop") and everything switches to the real backend.

## Run the frontend on your laptop

You need Node.js 24 (`node --version` should print v24.x).

```bash
cd frontend
npm install          # first time only; this also creates package-lock.json (commit it)
npm run dev          # start the site at http://localhost:3000 (demo mode)
```

Checks to run before pushing:

```bash
npm test             # unit tests (Vitest), run once
npm run lint         # ESLint
npm run typecheck    # generates Next.js types, then runs TypeScript
npm run build        # production build, exactly what Vercel will run
```

Other scripts:

```bash
npm start            # serve the production build from `npm run build` (http://localhost:3000)
npm run test:watch   # re-run the tests automatically every time you save a file
```

> **Setting up on a new laptop?** Follow **[SETUP.md](SETUP.md)**: a detailed step-by-step guide covering installing tools, connecting Neon, creating the tables, running both apps, checking everything works, and troubleshooting.

## Run the backend on your laptop

The API (Express + PostgreSQL on Neon) runs locally first; it moves to Google Cloud Run at go-live.

1. **Install and configure** (in a terminal):
   ```bash
   cd backend
   npm install                # first time only; commit the package-lock.json it creates
   copy .env.example .env     # Windows (macOS/Linux: cp .env.example .env)
   ```
   Open `backend/.env` and fill in:
   - `DATABASE_URL`: your Neon connection string (Neon → project → **Connect**, pooled).
   - `INTERNAL_API_KEY` and `IP_HASH_SALT`: generate each with
     `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
2. **Create the tables and add missing projects** (edit `backend/seed/projects.json` first if you like):
   ```bash
   npm run migrate            # applies migrations and adds projects whose slugs are missing
   ```
   The seed step leaves existing matching project rows unchanged; pending migrations still apply their listed SQL changes. `npm run seed` is available for a full sync; it updates matching projects and removes rows omitted from the JSON file.
3. **Start the API:** `npm run dev`. It listens on http://localhost:8080, and
   http://localhost:8080/health should show `{"status":"ok"}`.
4. **Point the website at it.** Create `frontend/.env.local` containing:
   ```
   BACKEND_URL=http://localhost:8080
   INTERNAL_API_KEY=<the same value as in backend/.env>
   ```
   Restart the frontend (`npm run dev` in `frontend`). Demo mode switches off: notes are saved in Neon,
   and search uses PostgreSQL.

Backend checks: `npm test`, `npm run typecheck` and `npm run build` in `backend`.

**Hide a note** (moderation): in Neon's SQL Editor, run `UPDATE guestbook_notes SET is_hidden = true WHERE id = 123;`.

## Make it yours

| What | Where |
|---|---|
| Name, role, email, GitHub, LinkedIn, repo URL, live URL | `frontend/src/content/site.ts` |
| Projects and sample notes (demo mode) | `frontend/src/content/demo-data.ts` |
| What the chat assistant knows about you (summary, skills, experience) | `frontend/src/content/profile.ts` |
| Colours, fonts, spacing, dark theme | `frontend/src/app/globals.css` (tokens at the top) |

`repoUrl` matters: the Stack section's "Code" links point at files in that repository on the `main` branch.

## Deploy the frontend on Vercel (free)

1. Push this repo to GitHub.
2. On vercel.com, choose **Add New > Project** and import the repository.
3. Set **Root Directory** to `frontend`. Vercel detects Next.js automatically.
4. Leave the environment variables empty for now (demo mode), then click **Deploy**.
5. Copy the live URL into `site.siteUrl` in `frontend/src/content/site.ts` and push again.

Every push to `main` now redeploys automatically.

## How to read the code

Start at the page and follow a guestbook note:

1. `frontend/src/app/page.tsx`: loads notes and projects on the server, lays out the page.
2. `frontend/src/components/Guestbook/Guestbook.tsx`: the form, `useActionState`, `useOptimistic`.
3. `frontend/src/app/api/guestbook/route.ts`: the Next.js route handler the browser calls.
4. `frontend/src/lib/relay.ts`: forwards to the API and merges the timings (or `lib/demo.ts` in demo mode).
5. `frontend/src/lib/journey.ts`: turns the timings into one number per layer and the chart layout.
6. `frontend/src/components/RequestJourney/RequestJourney.tsx`: draws the timing chart.
7. `frontend/src/theme/`: the light/dark theme switch and the boot script that applies it before the first paint.

Every file starts with a comment saying what it is for and who uses it.
