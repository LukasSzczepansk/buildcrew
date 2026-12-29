import { pool } from "@/db";
import { getVerifiedCurrentUser } from "@/lib/auth";
import { isUuid } from "@/lib/security";

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id"),
    u = await getVerifiedCurrentUser();
  if (!u?.onboardingCompleted || !isUuid(id))
    return new Response(null, { status: 404 });
  const {
    rows: [row],
  } = await pool.query(
    `SELECT c.image FROM test_covers c JOIN test_rounds t ON t.id=c.round_id
 JOIN users u ON u.id=t.owner WHERE t.id=$1 AND NOT u.is_suspended AND NOT EXISTS
 (SELECT 1 FROM blocks WHERE (blocker_id=$2 AND blocked_id=t.owner) OR (blocked_id=$2 AND blocker_id=t.owner))`,
    [id, u.id],
  );
  if (!row) return new Response(null, { status: 404 });
  return new Response(Uint8Array.from(Buffer.from(row.image, "base64")), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
