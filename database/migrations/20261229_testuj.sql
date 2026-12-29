BEGIN;
ALTER TABLE users ADD COLUMN IF NOT EXISTS test_credits integer NOT NULL DEFAULT 2;
CREATE TABLE IF NOT EXISTS test_rounds (
 id uuid PRIMARY KEY, owner uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 project uuid REFERENCES projects(id) ON DELETE SET NULL,
 title text NOT NULL, url text NOT NULL, version text NOT NULL, kind text NOT NULL,
 brief text NOT NULL, questions text[] NOT NULL, goal integer NOT NULL, remaining integer NOT NULL,
 closed boolean NOT NULL DEFAULT false, created timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT test_slots CHECK(goal BETWEEN 1 AND 50 AND remaining BETWEEN 0 AND goal)
);
CREATE UNIQUE INDEX IF NOT EXISTS test_version ON test_rounds(owner,url,version);
CREATE TABLE IF NOT EXISTS test_reviews (
 id uuid PRIMARY KEY, round_id uuid NOT NULL REFERENCES test_rounds(id) ON DELETE CASCADE,
 tester uuid REFERENCES users(id) ON DELETE SET NULL, rating integer NOT NULL,
 feedback text NOT NULL, bugs text NOT NULL, answers text[] NOT NULL, screenshot text,
 helpful boolean NOT NULL DEFAULT false, created timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT test_rating CHECK(rating BETWEEN 1 AND 5)
);
CREATE UNIQUE INDEX IF NOT EXISTS one_test ON test_reviews(round_id,tester);
CREATE INDEX IF NOT EXISTS tester_history ON test_reviews(tester);
COMMIT;
