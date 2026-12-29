import { pool } from "@/db";
export async function TestReputation({ id, en }: { id: string; en: boolean }) {
  const {
    rows: [r],
  } = await pool.query(
    `SELECT
 (SELECT count(*)::int FROM test_reviews WHERE tester=$1) total,
 (SELECT count(*)::int FROM test_reviews WHERE tester=$1 AND helpful) helpful,
 count(*) FILTER(WHERE s.state='done')::int done,
 count(*) FILTER(WHERE s.state='active' AND deadline<=now() AND submitted_by IS DISTINCT FROM $1)::int missed
 FROM test_swaps s JOIN test_rounds a ON a.id=s.offered JOIN test_rounds b ON b.id=s.requested
 WHERE $1 IN(a.owner,b.owner)`,
    [id],
  );
  return r.total || r.missed ? (
    <p className="mt-2 text-sm text-[var(--bc-muted)]">
      {en ? "Completed exchanges" : "Ukończone wymiany"} <b>{r.done}</b> ·{" "}
      {en ? "Missed deadlines" : "Niedotrzymane terminy"} <b>{r.missed}</b> ·{" "}
      {en ? "Helpful reviews" : "Przydatne opinie"}{" "}
      <b>
        {r.helpful}/{r.total}
      </b>
    </p>
  ) : null;
}
