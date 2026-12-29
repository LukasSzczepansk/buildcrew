import { pool } from "@/db";
import { isUuid } from "@/lib/security";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) return new Response(null, { status: 404 });
  const {
    rows: [r],
  } = await pool.query(
    `select media_type,media_data from social_posts p join users u on u.id=p.author_id where p.id=$1 and p.is_active and not u.is_suspended and (expires_at is null or expires_at>now())`,
    [id],
  );
  if (
    !r?.media_data ||
    !["image/webp", "video/mp4", "video/webm"].includes(r.media_type)
  )
    return new Response(null, { status: 404 });
  const bytes = Buffer.from(r.media_data, "base64");
  const headers = new Headers({
    "Content-Type": r.media_type,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, max-age=60",
    "Accept-Ranges": "bytes",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  });
  const m = req.headers.get("range")?.match(/^bytes=(\d+)-(\d*)$/);
  const start = m ? Number(m[1]) : 0,
    end = Math.min(m?.[2] ? Number(m[2]) : bytes.length - 1, bytes.length - 1);
  if (start > end)
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": "bytes */" + bytes.length },
    });
  if (m) headers.set("Content-Range", `bytes ${start}-${end}/${bytes.length}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(new Uint8Array(bytes.subarray(start, end + 1)), {
    status: m ? 206 : 200,
    headers,
  });
}
