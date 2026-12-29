import { pool } from "@/db";
import { getVerifiedCurrentUser } from "@/lib/auth";
import { isUuid } from "@/lib/security";

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id"),
    u = await getVerifiedCurrentUser();
  if (!u || !isUuid(id)) return new Response(null, { status: 404 });
  const {
    rows: [r],
  } = await pool.query(
    `SELECT screenshot FROM test_reviews v JOIN test_rounds t ON t.id=v.round_id
 WHERE v.id=$1 AND ($2=t.owner OR $2=v.tester)`,
    [id, u.id],
  );
  return r?.screenshot
    ? new Response(Uint8Array.from(Buffer.from(r.screenshot, "base64")), {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "private, no-store",
        },
      })
    : new Response(null, { status: 404 });
}
