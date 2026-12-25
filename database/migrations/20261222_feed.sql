BEGIN;
ALTER TABLE social_posts ADD COLUMN IF NOT EXISTS poll_options text[] NOT NULL DEFAULT '{}',
 ADD COLUMN IF NOT EXISTS media_type text, ADD COLUMN IF NOT EXISTS media_data text;
CREATE TABLE IF NOT EXISTS social_votes(
 post_id uuid NOT NULL REFERENCES social_posts(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 choice integer NOT NULL CHECK(choice between 0 and 4),
 PRIMARY KEY(post_id,user_id));
COMMIT;
