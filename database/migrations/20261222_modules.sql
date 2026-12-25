BEGIN;
CREATE TABLE IF NOT EXISTS bc_duels(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), creator uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 rival uuid REFERENCES users(id) ON DELETE CASCADE, title text NOT NULL, kind text NOT NULL, brief text NOT NULL,
 hours integer NOT NULL, art_a text NOT NULL, art_b text, ends timestamptz, created timestamptz NOT NULL DEFAULT now(),
 CHECK (creator<>rival));
CREATE INDEX IF NOT EXISTS bc_duels_ends ON bc_duels(ends);
CREATE TABLE IF NOT EXISTS bc_ballots(duel uuid REFERENCES bc_duels(id) ON DELETE CASCADE, voter uuid REFERENCES users(id) ON DELETE CASCADE, side integer NOT NULL CHECK(side IN (0,1)), PRIMARY KEY(duel,voter));
CREATE TABLE IF NOT EXISTS bc_replies(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),duel uuid NOT NULL REFERENCES bc_duels(id) ON DELETE CASCADE, author uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, body text NOT NULL,created timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS bc_tasks(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title text NOT NULL,kind text NOT NULL,body text NOT NULL,price integer NOT NULL CHECK(price>0),minutes integer NOT NULL CHECK(minutes>0),
 worker uuid REFERENCES users(id) ON DELETE SET NULL,stage text NOT NULL DEFAULT 'open',delivery text,created timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS bc_tasks_created ON bc_tasks(created);
CREATE TABLE IF NOT EXISTS bc_offers(task uuid REFERENCES bc_tasks(id) ON DELETE CASCADE, applicant uuid REFERENCES users(id) ON DELETE CASCADE, body text NOT NULL, PRIMARY KEY(task,applicant));
CREATE TABLE IF NOT EXISTS bc_pins(task uuid REFERENCES bc_tasks(id) ON DELETE CASCADE, person uuid REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(task,person));
COMMIT;
