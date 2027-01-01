import { pool } from "@/db";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { isUuid } from "@/lib/security";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return new Response(null, { status: 404 });
  const {
    rows: [row],
  } = await pool.query<{ data: string; owner: string | null; status: string }>(
    "select i.data,t.owner,t.status from cup27.images i join cup27.entries t on t.id=i.entry where i.id=$1",
    [id],
  );
  if (!row) return new Response(null, { status: 404 });
  const open = row.status === "in";
  if (!open) {
    const u = await getCurrentUser();
    if (!u || (u.id !== row.owner && !isAdmin(u.email, u.systemRole))) return new Response(null, { status: 404 });
  }
  return new Response(Uint8Array.from(Buffer.from(row.data, "base64")), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": open ? "public, max-age=3600" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
