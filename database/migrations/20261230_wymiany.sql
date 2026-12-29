BEGIN;
CREATE TABLE IF NOT EXISTS test_swaps (
 id uuid PRIMARY KEY, offered uuid NOT NULL REFERENCES test_rounds(id) ON DELETE CASCADE,
 requested uuid NOT NULL REFERENCES test_rounds(id) ON DELETE CASCADE,
 state text NOT NULL DEFAULT 'pending', created timestamptz NOT NULL DEFAULT now(),
 deadline timestamptz, submitted_by uuid REFERENCES users(id) ON DELETE SET NULL, draft jsonb
);
CREATE INDEX IF NOT EXISTS swaps_offered ON test_swaps(offered);
CREATE INDEX IF NOT EXISTS swaps_requested ON test_swaps(requested);
CREATE TABLE IF NOT EXISTS swap_messages (
 id uuid PRIMARY KEY, swap_id uuid NOT NULL REFERENCES test_swaps(id) ON DELETE CASCADE,
 sender uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, body text NOT NULL,
 created timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS swap_chat ON swap_messages(swap_id,created);
COMMIT;
