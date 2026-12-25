# Project instructions

These instructions apply to the whole repository.

## Working agreements

- Never open, read, print, parse, or copy the contents of any `.env` file, including `.env.local` and other `.env.*` files, anywhere in this project.
- Before implementing requested functionality, inspect the relevant code and docs. If a requirement that affects behavior or scope is unclear, ask one concise clarification question and wait for the answer before implementing that functionality. Once we have clarity, proceed without asking the same question again.
- Do not run `git pull`, `git push`, `git commit`, or `git merge` unless the user explicitly asks you to do so.

## Project map

- `frontend/` is the Next.js 16 App Router site, built with React 19, TypeScript, and CSS Modules.
- `backend/` is the Express 5 TypeScript API, backed by PostgreSQL. Database migrations and seed data live in `backend/migrations/` and `backend/seed/`.
- `docs/` contains design previews and the project plan. `README.md` describes the app and code paths; `SETUP.md` explains local setup.
- Vitest tests are kept near the code they cover or in each app's `test/` directory.
