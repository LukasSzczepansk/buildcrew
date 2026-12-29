"use server";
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
    path = await exchange(client, u.id, f, image);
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
