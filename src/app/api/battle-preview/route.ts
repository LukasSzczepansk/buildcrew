import { pool } from "@/db";
import { getVerifiedCurrentUser } from "@/lib/auth";
import { enabled } from "@/lib/modules";
import { isUuid } from "@/lib/security";
import { address } from "@/lib/battle-url";

// A separate document keeps external frames out of the main application's CSP.
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  const missing = () =>
    new Response(null, {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  if (
    !enabled.battles ||
    process.env.NEXT_PUBLIC_BATTLE_PREVIEWS === "off" ||
    !id ||
    !isUuid(id) ||
    !(await getVerifiedCurrentUser())?.onboardingCompleted
  )
    return missing();
  const { rows } = await pool.query(
    "select e.live_url from showcase_entries e where e.id=$1 and exists(select 1 from bc15_battles d where d.launch_a=e.id or d.launch_b=e.id)",
    [id],
  );
  const url = address(rows[0]?.live_url);
  if (!url || url.protocol !== "https:") return missing();
  const src = url.href
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  return new Response(
    `<!doctype html><html><head><meta charset="utf-8"><title>BuildCrew</title><style>body{margin:0}iframe{display:block;width:100vw;height:100vh;border:0}</style></head><body><iframe title="${url.hostname}" sandbox="allow-scripts" referrerpolicy="no-referrer" src="${src}"></iframe></body></html>`,
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "private, no-store",
        "Content-Security-Policy":
          "default-src 'none'; frame-src https:; style-src 'unsafe-inline'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'",
        "X-Frame-Options": "SAMEORIGIN",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Permissions-Policy":
          "camera=(), microphone=(), geolocation=(), payment=(), usb=(), autoplay=()",
      },
    },
  );
}
