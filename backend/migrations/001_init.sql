-- migrations/001_init.sql
-- Creates the two tables the API uses: projects (searchable portfolio work) and guestbook_notes.
-- Run by `npm run migrate`, which applies each migration file once, in order (see src/db/migrate.ts).
-- To change the schema later, add 002_something.sql; never edit a migration that has already run.

-- array_to_string() is marked STABLE, but a generated column (search_vector below) may only use
-- IMMUTABLE functions. For a plain text[] the result never changes, so this wrapper promises that.
CREATE FUNCTION immutable_array_to_string(arr text[], sep text) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE
  RETURN array_to_string(arr, sep);

-- Portfolio projects, loaded from seed/projects.json by `npm run seed`.
CREATE TABLE projects (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- URL-safe unique key, e.g. "this-portfolio": lowercase words joined by dashes.
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text NOT NULL,
  summary text NOT NULL,
  -- Technologies as a list, e.g. {Next.js,React,PostgreSQL}.
  tech text[] NOT NULL DEFAULT '{}',
  repo_url text,
  live_url text,
  year smallint NOT NULL CHECK (year BETWEEN 2000 AND 2100),
  -- Lower numbers show first when there is no search.
  sort_order integer NOT NULL DEFAULT 0,
  -- The full-text search document, kept up to date by PostgreSQL itself whenever a row changes.
  -- Weight A (title, tech) ranks above weight B (summary), so a match in the title counts more.
  search_vector tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('english', title), 'A') ||
    setweight(to_tsvector('english', immutable_array_to_string(tech, ' ')), 'A') ||
    setweight(to_tsvector('english', summary), 'B')
  ) STORED,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- A GIN index makes "which rows contain these words?" fast without scanning every row.
CREATE INDEX projects_search_idx ON projects USING GIN (search_vector);

-- Notes left by visitors.
CREATE TABLE guestbook_notes (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- Lengths match the API's limits; the CHECKs refuse names or messages that are only spaces.
  name varchar(40) NOT NULL CHECK (length(btrim(name)) > 0),
  message varchar(280) NOT NULL CHECK (length(btrim(message)) > 0),
  -- One-way SHA-256 hash of the visitor's IP (with a secret salt), used only for the rate limit.
  -- The real IP is never stored.
  ip_hash char(64) NOT NULL,
  -- Moderation: set to true to hide a note without deleting it.
  is_hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Speeds up "newest visible notes" (the guestbook list). Partial: hidden notes aren't indexed.
CREATE INDEX guestbook_notes_visible_recent_idx ON guestbook_notes (created_at DESC) WHERE NOT is_hidden;

-- Speeds up "how many notes did this visitor post in the last 10 minutes?" (the rate limit).
CREATE INDEX guestbook_notes_ip_recent_idx ON guestbook_notes (ip_hash, created_at DESC);
