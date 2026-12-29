CREATE TABLE IF NOT EXISTS test_covers (
 round_id uuid PRIMARY KEY REFERENCES test_rounds(id) ON DELETE CASCADE,
 image text NOT NULL,
 revision uuid NOT NULL
);
