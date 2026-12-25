-- Add the live site for WORKSTAT, including databases where the project was already seeded.
UPDATE projects
SET live_url = 'https://workstat.ai/'
WHERE slug = 'workstat'
  AND live_url IS DISTINCT FROM 'https://workstat.ai/';
