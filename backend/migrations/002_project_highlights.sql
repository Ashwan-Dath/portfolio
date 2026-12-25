-- Store project achievements separately from the short card summary, and allow undated work.
ALTER TABLE projects ALTER COLUMN year DROP NOT NULL;
ALTER TABLE projects ADD COLUMN highlights text[] NOT NULL DEFAULT '{}';

-- These were starter examples, not portfolio projects.
DELETE FROM projects WHERE slug IN ('sample-booking-dashboard', 'sample-payments-api');
