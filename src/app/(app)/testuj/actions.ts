"use server";
import { compressCover, siteCover } from "./covers";
import { isUuid } from "@/lib/security";
import { pool } from "@/db";
import { getVerifiedCurrentUser } from "@/lib/auth";
import { enforceUserRateLimit } from "@/lib/security";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import sharp from "sharp";
import { exchange, ExchangeError } from "./exchange";

export async function submitTest(f: FormData) {
  const u = await getVerifiedCurrentUser();
  if (!u?.onboardingCompleted) redirect("/login");
  if (await enforceUserRateLimit("testuj", u.id, 80, 3600)) return "rate";
  const op = String(f.get("op")),
    id = String(f.get("id"));
  const editing = ["cover", "fetchCover", "clearCover"].includes(op);
  let cover: string | null = null;
  if (editing || op === "new") {
    let url = String(f.get("url"));
    if (editing) {
      if (!isUuid(id)) return "invalid";
      const {
        rows: [row],
      } = await pool.query(
        "SELECT url FROM test_rounds WHERE id=$1 AND owner=$2",
        [id, u.id],
      );
      if (!row) return "invalid";
      url = row.url;
    }
    const file = f.get("cover");
    if ((op === "cover" || op === "new") && file instanceof File && file.size) {
      try {
        if (file.size > 3000000) return "image";
        cover = await compressCover(Buffer.from(await file.arrayBuffer()));
      } catch {
        return "image";
      }
    } else if (op === "cover") return "image";
    else if (op === "fetchCover" || (op === "new" && f.has("automatic"))) {
      cover = await siteCover(url);
      if (!cover && editing) return "noCover";
    }
  }
  let image = null;
  const file = f.get("image");
  if (
    ["review", "submit"].includes(String(f.get("op"))) &&
    file instanceof File &&
    file.size
  ) {
    if (file.size > 3000000) return "image";
    try {
      const input = sharp(Buffer.from(await file.arrayBuffer()), {
        limitInputPixels: 16000000,
      });
      if (
        !["png", "jpeg", "webp"].includes((await input.metadata()).format ?? "")
      )
        return "image";
      image = (
        await input
          .rotate()
          .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
          .webp({ quality: 78 })
          .toBuffer()
      ).toString("base64");
    } catch {
      return "image";
    }
  }
  const client = await pool.connect();
  let path;
  try {
    await client.query("BEGIN");
    path = editing
      ? "/testuj?tab=mine&id=" + id
      : await exchange(client, u.id, f, image);
    if (cover || op === "clearCover") {
      const key = editing
        ? id
        : new URL(path, "https://buildcreww.pl").searchParams.get("id");
      if (op === "clearCover")
        await client.query(
          "DELETE FROM test_covers WHERE round_id=$1 AND EXISTS(SELECT 1 FROM test_rounds WHERE id=$1 AND owner=$2)",
          [key, u.id],
        );
      else
        await client.query(
          `INSERT INTO test_covers(round_id,image,revision) SELECT id,$3,$4 FROM test_rounds WHERE id=$1 AND owner=$2
 ON CONFLICT(round_id) DO UPDATE SET image=excluded.image,revision=excluded.revision`,
          [key, u.id, cover, crypto.randomUUID()],
        );
    }
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    if (e instanceof ExchangeError) return e.message;
    if (e instanceof ZodError) return "invalid";
    if ((e as { code?: string }).code === "23505") return "duplicate";
    console.error("Test exchange failed", (e as { code?: string }).code);
    return "error";
  } finally {
    client.release();
  }
  revalidatePath("/testuj");
  redirect(path);
}
