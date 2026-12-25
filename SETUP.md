# Setup guide: run the portfolio on any laptop

Step-by-step instructions to get this project running on a fresh laptop: install the tools, get the code, connect the database, run the backend and the frontend, and check everything works. Follow the parts in order. Each part says how to check it worked before moving on.

> Commands are for **Windows PowerShell**. Where macOS or Linux differ, the alternative is shown next to it.

---

## Quick start: the 6 steps

Already have Node.js 24 and Git, and the code on the laptop? These 6 steps are all you need. Each one links to its detailed section below. Use **two terminals**: terminal 1 for the backend, terminal 2 for the frontend.

### Step 1: Copy your Neon connection string

1. Open https://neon.tech and go to your Singapore project.
2. Click **Connect** (top right of the project dashboard).
3. Choose branch **production**, database **neondb**, role **neondb_owner**, and keep **Connection pooling ON**.
4. Copy the string. It looks like:
   `postgresql://neondb_owner:xxxx@ep-...-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require`

It contains your database password: never paste it into chats, GitHub or code files. If the branch shows "archived", it wakes up by itself on the first connection. ([details](#4-get-the-neon-database-connection-string))

### Step 2: Set up the backend (terminal 1)

```powershell
cd <the project folder>\backend
npm install
Copy-Item .env.example .env
```

Generate two secrets. Run this **twice** and copy each output:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Open the settings file with `notepad .env` and fill in:

```
DATABASE_URL=<your Neon connection string>
INTERNAL_API_KEY=<first generated value>
IP_HASH_SALT=<second generated value>
```

Save and close. ([details](#5-set-up-the-backend))

### Step 3: Create the tables and load your projects

```powershell
npm run migrate
```

This applies pending migrations and adds only project slugs that are missing. The seed step does not overwrite existing matching rows. Pending migrations can still make their stated schema changes, remove the two retired starter rows, and set WORKSTAT's live link. You should see migration messages followed by `Added N missing projects.` (`N` is zero if all listed projects already exist.)

> **Got `'tsx' is not recognized as an internal or external command`?** The backend's packages aren't installed: `npm install` in step 2 was skipped, or was run in a different folder. In the `backend` folder, run `npm install`, then `npm run migrate` again. Check that a `backend\node_modules` folder now exists.

To check in Neon, open **SQL Editor** and run `SELECT slug, title FROM projects ORDER BY sort_order;`. ([details](#6-create-the-database-tables-and-load-your-projects))

### Step 4: Start the backend

```powershell
npm run dev
```

Wait for `API listening on http://localhost:8080`, then **leave this terminal running**. In the browser, http://localhost:8080/health should show `{"status":"ok"}`. ([details](#7-start-the-backend))

### Step 5: Point the frontend at the backend (terminal 2)

```powershell
cd <the project folder>\frontend
npm install
notepad .env.local
```

Notepad offers to create the file; say **Yes**. Put in these two lines, using the **same** key as `INTERNAL_API_KEY` in `backend\.env`:

```
BACKEND_URL=http://localhost:8080
INTERNAL_API_KEY=<the same first generated value>
```

Save, then start the site:

```powershell
npm run dev
```

If the frontend was already running, stop it with **Ctrl+C** and start it again: it only reads `.env.local` at startup. ([details](#8-set-up-and-start-the-frontend))

### Step 6: Check it works

Open **http://localhost:3000**:

- The **"Demo mode"** notices are gone.
- The projects in **Work** come from Neon. Search `postgres` to try PostgreSQL full-text search.
- Send a guestbook note. The chart shows real timings, and the note appears in Neon's SQL Editor:
  `SELECT id, name, message, created_at FROM guestbook_notes ORDER BY id DESC;`
- Send 4 notes within 10 minutes. The 4th is refused, which shows the rate limit works.
- Reload the page. Your note is still there because it was saved for real (the list can take up to 60 seconds to refresh, because the page is cached).

Something wrong? See [Troubleshooting](#14-troubleshooting). For the full checklist, see [section 9](#9-check-everything-works).

---

## Contents

1. [What you are setting up](#1-what-you-are-setting-up)
2. [Install the tools (once per laptop)](#2-install-the-tools-once-per-laptop)
3. [Get the code from GitHub](#3-get-the-code-from-github)
4. [Get the Neon database connection string](#4-get-the-neon-database-connection-string)
5. [Set up the backend](#5-set-up-the-backend)
6. [Create the database tables and load your projects](#6-create-the-database-tables-and-load-your-projects)
7. [Start the backend](#7-start-the-backend)
8. [Set up and start the frontend](#8-set-up-and-start-the-frontend)
9. [Check everything works](#9-check-everything-works)
10. [Run the automated checks](#10-run-the-automated-checks)
11. [Everyday use](#11-everyday-use)
12. [Change your content](#12-change-your-content)
13. [Save your changes to GitHub](#13-save-your-changes-to-github)
14. [Troubleshooting](#14-troubleshooting)
15. [What comes next (going live)](#15-what-comes-next-going-live)

---

## 1. What you are setting up

```
Browser ──► Frontend (Next.js) ──► Backend API (Express) ──► Database (PostgreSQL on Neon)
            http://localhost:3000   http://localhost:8080      in the cloud (Singapore)
```

| Part | Folder | What it does |
|---|---|---|
| **Frontend** | `frontend/` | The website: hero, guestbook with the timing chart, project search, light/dark theme, the UI Lab, the 3D robot. |
| **Backend** | `backend/` | The API: saves and lists guestbook notes, searches projects, measures its own timings. |
| **Database** | Neon (cloud) | PostgreSQL with two tables: `projects` and `guestbook_notes`. |

On your laptop the frontend and backend both run locally, and only the database is in the cloud. At go-live (part 15) the frontend moves to Vercel and the backend to Google Cloud Run; the code stays the same.

**Demo mode.** If the frontend isn't told where the backend is, it runs in demo mode with sample data and simulated timings, and the page says "Demo mode". That's handy for working on the design without the backend running.

---

## 2. Install the tools (once per laptop)

| Tool | Why | Get it |
|---|---|---|
| **Node.js 24 (LTS)** | Runs the frontend and backend | https://nodejs.org (choose 24.x LTS) |
| **Git** | Downloads and uploads the code | https://git-scm.com |
| **A code editor** (e.g. VS Code) | Editing files | https://code.visualstudio.com |

**Check:** open a new terminal and run:

```powershell
node --version   # should print v24.something
npm --version    # should print a version number
git --version    # should print a version number
```

A different Node version (for example 26) usually still works. npm will print an `EBADENGINE` warning during install, which you can ignore.

---

## 3. Get the code from GitHub

The code lives at **https://github.com/Ashwan-Dath/portfolio**.

### 3a. On a laptop that doesn't have the code yet

```powershell
cd C:\Projects            # or any folder you like
git clone https://github.com/Ashwan-Dath/portfolio.git
cd portfolio
```

### 3b. Use the right GitHub account (if the laptop is signed in to a different one)

Run these **inside the project folder**. They apply to this folder only, not the whole laptop.

```powershell
git config user.name "Ashwan-Dath"
git config user.email "<your GitHub no-reply email>"
git remote set-url origin https://Ashwan-Dath@github.com/Ashwan-Dath/portfolio.git
```

- The no-reply email is on GitHub under **Settings → Emails** and looks like `12345678+Ashwan-Dath@users.noreply.github.com`.
- Putting `Ashwan-Dath@` in the URL makes Windows sign in to that account for this repo, even if the laptop's usual GitHub account is different.
- The first `git push` opens a browser sign-in: sign in as **Ashwan-Dath**.

### 3c. On a laptop that already has the code

```powershell
cd <the project folder>
git pull
```

**Check:** the folder contains `frontend`, `backend`, `README.md` and this `SETUP.md`.

---

## 4. Get the Neon database connection string

The database already exists: Neon project in **AWS Asia Pacific 1 (Singapore)**.

1. Sign in at https://neon.tech and open the project.
2. Click **Connect** (top right of the project dashboard).
3. Choose:
   - Branch: **production**
   - Database: **neondb**
   - Role: **neondb_owner**
   - **Connection pooling: ON**
4. Copy the connection string. It looks like:
   ```
   postgresql://neondb_owner:xxxxxxxx@ep-something-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
   ```

> **Keep it secret.** The string contains the database password. Never paste it into chats, GitHub, screenshots or code files. It only goes into `backend/.env` (part 5), which git ignores.

If the Neon dashboard says **"Branch archived"**, that's normal on the free plan after a quiet period. The first connection wakes it automatically, and may take a few seconds.

---

## 5. Set up the backend

Open a terminal, **terminal 1** (the backend's):

```powershell
cd <the project folder>\backend
npm install
```

`npm install` downloads the packages into `backend/node_modules` (git ignores this folder). The first time, it also creates `backend/package-lock.json`. **Commit that file** (part 13), because CI and the Docker build need it.

### 5a. Create the settings file

```powershell
Copy-Item .env.example .env     # macOS/Linux: cp .env.example .env
```

### 5b. Generate two secrets

Run this **twice** and keep both outputs:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Each output is a 64-character random string.

### 5c. Fill in `backend/.env`

```powershell
notepad .env                    # macOS: open -e .env    Linux: nano .env
```

Set these lines (leave the others as they are):

```
DATABASE_URL=<the Neon connection string from part 4>
INTERNAL_API_KEY=<the first generated secret>
IP_HASH_SALT=<the second generated secret>
```

What each setting is:

| Setting | Meaning |
|---|---|
| `DATABASE_URL` | Where the database is and how to log in. |
| `INTERNAL_API_KEY` | Password between the frontend's server and the backend. Only the website's server can call the API. Must be **identical** in `frontend/.env.local` (part 8). |
| `IP_HASH_SALT` | Secret used to turn visitor IPs into one-way fingerprints for the guestbook rate limit. Real IPs are never stored. |
| `PORT` | Port the API listens on locally (8080). |
| `LOG_LEVEL` | How much the API logs (`info` is fine). |

Save and close.

> On a second laptop, **reuse the same three values** as on the first one (copy your `.env` over privately, for example via a password manager), so both laptops use the same database and keys.

---

## 6. Create the database tables and load your projects

Still in terminal 1, in the `backend` folder:

```powershell
npm run migrate
```

> If this prints **`'tsx' is not recognized as an internal or external command`**, the packages aren't installed. Run `npm install` in the `backend` folder (part 5), check that `backend\node_modules` exists, then run `npm run migrate` again.

This applies pending files from `backend/migrations/`, then adds projects from `backend/seed/projects.json` only when their slug is missing. The seed step leaves existing matching rows unchanged. Pending migrations also apply their listed SQL changes: migration 002 removes the two retired starter slugs, and migration 003 sets WORKSTAT's live link. Expect migration messages followed by **`Added N missing projects.`** If there are no pending migrations, **`Database is up to date.`** is fine; the missing-project check still runs.

Use the separate full sync command only when you want to update existing rows and remove rows missing from the JSON file:

```powershell
npm run seed
```

This loads your projects from `backend/seed/projects.json`. Expected output: **`Seeded 6 projects.`** It updates matching slugs and deletes database projects omitted from the file.

### Check it in Neon

In the Neon dashboard, open **SQL Editor** and run:

```sql
SELECT slug, title, year FROM projects ORDER BY sort_order;
```

You should see your projects. The database now has:

| Table | Holds |
|---|---|
| `projects` | Your projects, plus a full-text search index |
| `guestbook_notes` | Visitor notes (empty for now) |
| `schema_migrations` | Which migration files have run (bookkeeping) |

---

## 7. Start the backend

Still in terminal 1:

```powershell
npm run dev
```

Wait for **`API listening on http://localhost:8080`**. **Leave this terminal open.** The backend runs as long as it stays open, and restarts by itself when you save a code change.

### Check it

- Open **http://localhost:8080/health** in the browser. You should see `{"status":"ok"}`.
- Optional: ask the API for projects directly, in a **new** terminal:
  ```powershell
  Invoke-RestMethod http://localhost:8080/v1/projects -Headers @{ 'X-Internal-Key' = '<your INTERNAL_API_KEY>' }
  ```
  You should get your projects and a `timings` object. Without the header you get **401 UNAUTHORIZED**, which is correct: only the website may call the API.

---

## 8. Set up and start the frontend

Open a **second terminal, terminal 2** (the frontend's):

```powershell
cd <the project folder>\frontend
npm install
notepad .env.local              # say "Yes" to create the file. macOS/Linux: nano .env.local
```

Put these two lines in `frontend/.env.local`:

```
BACKEND_URL=http://localhost:8080
INTERNAL_API_KEY=<exactly the same value as INTERNAL_API_KEY in backend/.env>
```

Save and close, then start the site:

```powershell
npm run dev
```

Wait for **`Ready`** and **`Local: http://localhost:3000`**. Leave this terminal open too.

> The frontend reads `.env.local` **only when it starts**. If you change the file, stop the frontend with **Ctrl+C** and run `npm run dev` again.

---

## 9. Check everything works

Open **http://localhost:3000** and go through this list:

| # | Check | What you should see |
|---|---|---|
| 1 | Page loads | Hero "WATCH THE STACK RUN.", the guestbook card, Work and Stack sections. |
| 2 | Real backend in use | **No** "Demo mode" notices on the page or in the footer. |
| 3 | Projects come from Neon | The Work section lists the projects from `seed/projects.json`. |
| 4 | PostgreSQL search | Type `postgres` or `reac` in "Search projects". Matching projects appear, with "PostgreSQL answered in N ms". |
| 5 | Save a note | Enter a name and message and click **Send note**. The page scrolls to the timing chart, the bars draw, and the summary says "Your note passed through 5 layers in N ms" with no "simulated". |
| 6 | Note is in the database | In Neon's SQL Editor: `SELECT id, name, message, created_at FROM guestbook_notes ORDER BY id DESC;` |
| 7 | Rate limit | Send 4 notes within 10 minutes. The 4th is refused with "You can leave 3 notes every 10 minutes". |
| 8 | Survives reload | Reload the page. Your notes are still listed (the list can take up to 60 seconds to refresh, because the page is cached). |
| 9 | Theme | Click the **Light / Dark** switch in the header. The choice is remembered; without one, the site follows your system setting. |
| 10 | Robot | The robot walks in, greets you, roams, performs moves, and points at **Send note** when the form is in view. Click it to chat. |

If any check fails, see [Troubleshooting](#14-troubleshooting).

---

## 10. Run the automated checks

Stop nothing; open a third terminal.

**Backend:**

```powershell
cd <the project folder>\backend
npm test              # unit tests (no database needed)
npm run typecheck     # TypeScript type check
npm run build         # compiles to backend/dist (what Docker runs)
```

**Frontend:**

```powershell
cd <the project folder>\frontend
npm test              # unit tests
npm run lint          # ESLint
npm run typecheck     # TypeScript type check
npm run build         # production build (what Vercel runs)
```

Each command should finish without errors. GitHub runs the same checks automatically on every push (part 13).

---

## 11. Everyday use

Once set up, starting work each day is just:

```powershell
# terminal 1
cd <the project folder>\backend
npm run dev

# terminal 2
cd <the project folder>\frontend
npm run dev
```

Then open http://localhost:3000. Stop either one with **Ctrl+C**.

| Task | Command (in `backend`) |
|---|---|
| Apply new database changes (after pulling new migration files) | `npm run migrate` |
| Add missing projects after editing `seed/projects.json` | `npm run migrate` |
| Sync listed projects and remove database rows omitted from the file | `npm run seed` |
| Hide an unwanted guestbook note | In Neon SQL Editor: `UPDATE guestbook_notes SET is_hidden = true WHERE id = 123;` |
| Show it again | `UPDATE guestbook_notes SET is_hidden = false WHERE id = 123;` |

**Work on the design without the backend:** remove (or comment out with `#`) the `BACKEND_URL` line in `frontend/.env.local` and restart the frontend. It goes back to demo mode.

---

## 12. Change your content

| What | File |
|---|---|
| Name, role, email, GitHub, LinkedIn, repo URL, live URL | `frontend/src/content/site.ts` |
| What the chat robot knows about you (summary, skills, experience) | `frontend/src/content/profile.ts` |
| Your projects (real data) | `backend/seed/projects.json`; run `npm run migrate` to add missing slugs or `npm run seed` to sync all rows |
| Projects and notes shown in demo mode | `frontend/src/content/demo-data.ts` |
| What the robot says and does | `frontend/src/components/ChatWidget/ChatWidget.tsx` (`GREETING_LINES`, `TALK_LINES`, `ACTS`, `GUIDE_LINES`) |
| Colours, fonts, dark theme | `frontend/src/app/globals.css` (tokens at the top) |

Set `repoUrl` in `site.ts` to `https://github.com/Ashwan-Dath/portfolio`, because the Stack section's "Code" links point there.

---

## 13. Save your changes to GitHub

From the project folder:

```powershell
git status                     # see what changed
git add .
git status                     # double-check: no node_modules, .next, dist, .env or .env.local files listed
git commit -m "Describe what you changed"
git push
```

- `.gitignore` already keeps `node_modules`, build output, `.env` and `.env.local` out of git. If any of them shows up in `git status`, stop and fix that before committing.
- After pushing, open the repo on GitHub and go to the **Actions** tab. **Frontend CI** and/or **Backend CI** run the checks from part 10. A green tick means everything passed. A red cross means something failed: click it to see which step and why.

---

## 14. Troubleshooting

| You see | Cause and fix |
|---|---|
| `'tsx' is not recognized as an internal or external command` (on `npm run migrate`, `npm run seed` or `npm run dev` in `backend`) | The backend's packages aren't installed (no `backend\node_modules` folder). In the `backend` folder run `npm install`, then repeat the command. |
| `'next' is not recognized as an internal or external command` (on `npm run dev` in `frontend`) | The frontend's packages aren't installed. In the `frontend` folder run `npm install`, then repeat the command. |
| `npm install` fails with network or permission errors | Check your internet connection, close editors or terminals that may be locking files, and run it again. As a last resort, delete that folder's `node_modules` and run `npm install` again. |
| `EBADENGINE` warning during install | Your Node version isn't 24. Just a warning; it usually still works. |
| `Invalid environment: DATABASE_URL` (or another name) | That setting in `backend/.env` is missing or wrong. `INTERNAL_API_KEY` needs 32+ characters and `IP_HASH_SALT` 16+. |
| `DATABASE_URL is not set` when running migrate/seed | You're not in the `backend` folder, or `backend/.env` doesn't exist (part 5a). |
| migrate/seed hangs, times out or says the connection was refused | Check the Neon string was copied whole, with no spaces or line breaks. A sleeping or archived Neon database can take a few seconds to wake; try again. Check your internet connection. |
| `password authentication failed` | The password in the connection string is wrong. Copy it again from Neon's **Connect** dialog, or reset the role password there. |
| An "SSL mode" security warning | Harmless: the connection is still encrypted. Changing `sslmode=require` to `sslmode=verify-full` in the string silences it. |
| `relation "projects" does not exist` | Tables aren't created. Run `npm run migrate`; it creates tables and adds missing projects. |
| `port 8080 is already in use` | Another program uses 8080, or the backend is already running in another terminal. Close it, or set `PORT=8081` in `backend/.env` and use `http://localhost:8081` in `frontend/.env.local`. |
| The website still shows "Demo mode" | `frontend/.env.local` is missing, misnamed, or in the wrong folder (it must be in `frontend/`), or the frontend wasn't restarted after creating it. |
| Sending a note says the API is "waking up or unreachable" | The backend isn't running. Start it (part 7), and check `BACKEND_URL` is `http://localhost:8080`. |
| Sending a note says "The API had a problem" | The two `INTERNAL_API_KEY` values (backend `.env` and frontend `.env.local`) don't match exactly. |
| The note doesn't appear after reload | The page list is cached for up to 60 seconds. Wait a minute and reload. |
| `Updates were rejected` when pushing | Someone (or another laptop) pushed first. Run `git pull`, then `git push`. |
| `Permission denied to <other account>` when pushing | The push used the laptop's other GitHub account. Redo part 3b. |

If you're stuck, copy the **exact** error text from the terminal (not a summary) when asking for help.

---

## 15. What comes next (going live)

Not done yet. Each step will get its own detailed guide when we get there.

1. **AI answers for the robot.** Choose an AI provider and get an API key (paid per message, with a monthly spending cap). Add a `/v1/chat` endpoint to the backend that answers only from `profile.ts`, with a per-visitor question limit.
2. **Google Cloud.** Create an account and project, add a billing card, and set a **$1 budget alert**. Install the gcloud CLI.
3. **Backend on Cloud Run** (Singapore, `asia-southeast1`). A GitHub Actions workflow builds the Docker image, runs `migrate` and `seed`, and deploys. The secrets (`DATABASE_URL`, `INTERNAL_API_KEY`, `IP_HASH_SALT`) live in Google Secret Manager, never in GitHub.
4. **Frontend on Vercel.** Import the repo with Root Directory `frontend`, function region **Singapore (`sin1`)**, and set `BACKEND_URL` (the Cloud Run URL) and `INTERNAL_API_KEY` in Vercel's settings.
5. **Make the repo public** once your real details are in, so the "Code" links work for visitors.
