"use server";
import { enforceUserRateLimit } from "@/lib/security";
import { pool } from "@/db";
import { getVerifiedCurrentUser, isAdmin } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { play, Rule } from "./engine";
import { readImages } from "./images";

/** Entry form. Returns an error code instead of redirecting, so nothing typed is lost. */
export async function enter(f: FormData): Promise<{ error: string } | undefined> {
  const u = await getVerifiedCurrentUser();
  if (!u || u.isSuspended) redirect("/login?next=/cup/zglos");
  const act = f.get("act");
  if (act !== "join" && act !== "edit") return { error: "error" };
  if (await enforceUserRateLimit("cup27-entry", u.id, 20, 600))
    return { error: "rate" };
  const images = await readImages(f.getAll("image"));
  if (!images) return { error: "image" };
  const db = await pool.connect();
  try {
    await db.query("begin");
    await play(db, u.id, false, f, images);
    await db.query("commit");
  } catch (err) {
    await db.query("rollback");
    if (err instanceof Rule) return { error: err.message };
    const code = (err as { code?: string }).code;
    if (code === "23505") return { error: "duplicate" };
    console.error("Cup entry failed", code);
    return { error: "error" };
  } finally {
    db.release();
  }
  redirect("/cup?tab=home&msg=" + (act === "join" ? "joined" : "edited"));
}

export async function submit(f: FormData) {
  const u = await getVerifiedCurrentUser();
  if (!u || u.isSuspended) redirect("/login?next=/cup");
  if (await enforceUserRateLimit("cup27", u.id, 90, 60))
    redirect("/cup?msg=error");
  if (
    f.get("act") === "vote" &&
    (process.env.CUP_TURNSTILE_SECRET ||
      process.env.NEXT_PUBLIC_CUP_TURNSTILE_KEY)
  ) {
    const secret = process.env.CUP_TURNSTILE_SECRET;
    const response = String(f.get("cf-turnstile-response") || "");
    if (!secret || !response || !process.env.NEXT_PUBLIC_CUP_TURNSTILE_KEY)
      redirect("/cup?msg=error");
    const checked = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({ secret, response }),
        signal: AbortSignal.timeout(7000),
        cache: "no-store",
      },
    )
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    if (!checked?.success || checked.action !== "cup_vote")
      redirect("/cup?msg=error");
  }
  const db = await pool.connect();
  const act = f.get("act");
  let result = act === "leave" ? "left" : "ok";
  try {
    await db.query("begin");
    await play(db, u.id, isAdmin(u.email, u.systemRole), f);
    await db.query("commit");
  } catch (err) {
    await db.query("rollback");
    const code = (err as { code?: string }).code;
    result = code === "23505" ? "duplicate" : "error";
    if (!(err instanceof Rule) && code !== "23505")
      console.error("Cup action failed", code);
  } finally {
    db.release();
  }
  const page = String(f.get("back"));
  // The admin menu shows how many entries are waiting, and it lives in the layout.
  if (page.startsWith("/admin/")) revalidatePath("/admin", "layout");
  const known =
    /^\/(cup(\/mecz\/[1-9]\d?|\?tab=[a-z]+)?|admin\/cup(\?status=[a-z]+)?)$/.test(page);
  redirect(
    (known ? page : "/cup") +
      (known && page.includes("?") ? "&" : "?") +
      "msg=" +
      result,
  );
}
