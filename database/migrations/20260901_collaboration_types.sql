-- BuildCrew: make collaboration terms explicit across profiles and projects.
-- Safe for existing data: project collaboration_type is nullable until old projects are reviewed.

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS collaboration_preferences text[] NOT NULL DEFAULT '{}'::text[];

ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS collaboration_type text;

ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS compensation_details text;

-- Only backfill cases that can be inferred with reasonable confidence.
UPDATE projects
SET collaboration_type = CASE
  WHEN project_type = 'OPEN_SOURCE' THEN 'OPEN_SOURCE'
  WHEN 'HOBBY' = ANY(character) THEN 'HOBBY'
  WHEN 'PORTFOLIO' = ANY(character) THEN 'PORTFOLIO'
  WHEN 'COMMERCIAL' = ANY(character) THEN 'PAID'
  ELSE collaboration_type
END
WHERE collaboration_type IS NULL;

CREATE INDEX IF NOT EXISTS projects_collaboration_type_idx
  ON projects (collaboration_type);
