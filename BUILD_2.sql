BEGIN;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS crew_preferences jsonb;
ALTER TABLE project_roles ADD COLUMN IF NOT EXISTS terms jsonb;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS renewed_at timestamptz NOT NULL DEFAULT now();
CREATE TABLE IF NOT EXISTS crew_actions(
 id uuid PRIMARY KEY, owner uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind text NOT NULL,target uuid NOT NULL,value text NOT NULL,note text NOT NULL DEFAULT '',at timestamptz NOT NULL DEFAULT now());
CREATE UNIQUE INDEX IF NOT EXISTS crew_action_key ON crew_actions(owner,kind,target);
CREATE TABLE IF NOT EXISTS crew_duels(
 id uuid PRIMARY KEY,voter uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 a uuid NOT NULL REFERENCES showcase_entries(id) ON DELETE CASCADE,
 b uuid NOT NULL REFERENCES showcase_entries(id) ON DELETE CASCADE,
 won boolean NOT NULL,at timestamptz NOT NULL DEFAULT now());
CREATE UNIQUE INDEX IF NOT EXISTS crew_duel_key ON crew_duels(voter,a,b);
CREATE TABLE IF NOT EXISTS crew_covers(project_id uuid PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,image text NOT NULL);
COMMIT;
