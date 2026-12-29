BEGIN;
DO $$ BEGIN
 IF to_regclass('launch_signals') IS NULL THEN RAISE EXCEPTION 'Install BuildCrew 1.1 first'; END IF;
END $$;
ALTER TABLE showcase_entries ADD COLUMN IF NOT EXISTS release_note text,
 ADD COLUMN IF NOT EXISTS release_history jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE showcase_comments ADD COLUMN IF NOT EXISTS topic text NOT NULL DEFAULT 'general',
 ADD COLUMN IF NOT EXISTS resolved boolean NOT NULL DEFAULT false;
COMMIT;
