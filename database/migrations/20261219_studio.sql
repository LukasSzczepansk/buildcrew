BEGIN;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS recruitment_confirmed_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE projects ADD COLUMN IF NOT EXISTS collaboration_type text, ADD COLUMN IF NOT EXISTS compensation_details text;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS pipeline_stage text NOT NULL DEFAULT 'NEW', ADD COLUMN IF NOT EXISTS owner_note text;
CREATE TABLE IF NOT EXISTS studio_items(
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind text NOT NULL,
 target text NOT NULL,
 body text NOT NULL DEFAULT '',
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,kind,target)
);
CREATE INDEX IF NOT EXISTS studio_recent_idx ON studio_items(kind,updated_at);
CREATE INDEX IF NOT EXISTS studio_target_idx ON studio_items(kind,target);
CREATE INDEX IF NOT EXISTS bc_roles_idx ON project_roles(project_id,role_type);
CREATE INDEX IF NOT EXISTS bc_slots_idx ON project_members(role_id);
CREATE INDEX IF NOT EXISTS bc_profiles_idx ON profiles(role,level) WHERE onboarding_completed;
CREATE INDEX IF NOT EXISTS bc_applicant_idx ON applications(applicant_id,created_at);
CREATE INDEX IF NOT EXISTS projects_collaboration_type_idx ON projects(collaboration_type);
CREATE TABLE IF NOT EXISTS studio_reviews(
 project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 author_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 subject_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 scores integer[] NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(project_id,author_id,subject_id)
);
CREATE INDEX IF NOT EXISTS studio_subject_idx ON studio_reviews(subject_id);
COMMIT;
