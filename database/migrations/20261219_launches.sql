BEGIN;
ALTER TABLE showcase_entries ADD COLUMN IF NOT EXISTS published_at timestamptz,
 ADD COLUMN IF NOT EXISTS revision_of uuid REFERENCES showcase_entries(id) ON DELETE CASCADE,
 ADD COLUMN IF NOT EXISTS pricing text NOT NULL DEFAULT 'UNKNOWN',
 ADD COLUMN IF NOT EXISTS product_language text NOT NULL DEFAULT 'OTHER',
 ADD COLUMN IF NOT EXISTS platform text NOT NULL DEFAULT 'OTHER',
 ADD COLUMN IF NOT EXISTS video_url text;
UPDATE showcase_entries SET published_at=coalesce(reviewed_at,created_at) WHERE review_status='APPROVED' AND published_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS launch_revision_unique ON showcase_entries(revision_of);
CREATE INDEX IF NOT EXISTS launch_public_idx ON showcase_entries(review_status,published_at);
CREATE TABLE IF NOT EXISTS launch_signals(
 entry_id uuid NOT NULL REFERENCES showcase_entries(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(entry_id,user_id,kind));
CREATE INDEX IF NOT EXISTS launch_signals_user_idx ON launch_signals(user_id,kind);
COMMIT;
