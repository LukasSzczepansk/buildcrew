import { pool } from "@/db";
import { getVerifiedCurrentUser } from "@/lib/auth";
import { isUuid } from "@/lib/security";
import { enabled } from "@/lib/modules";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params,
    user = await getVerifiedCurrentUser();
  const missing = () => new Response(null, { status: 404 });
  if (!enabled.battles || !user?.onboardingCompleted || !isUuid(id))
    return missing();
  const side = new URL(req.url).searchParams.get("side");
  const {
    rows: [r],
  } = await pool.query(
    `select case when $3='1' then art_b else art_a end as data from bc_duels d join users a on d.creator=a.id left join users b on d.rival=b.id where d.id=$1 and (d.rival is not null or d.creator=$2) and not a.is_suspended and not coalesce(b.is_suspended,false)`,
    [id, user.id, side],
  );
  if (!r?.data) return missing();
  return new Response(new Uint8Array(Buffer.from(r.data, "base64")), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
