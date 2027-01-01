import "server-only";
import sharp from "sharp";
import type { Picture } from "./engine";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const MAX_IMAGES = 5;

/** Form values are either ids of pictures already saved or new files. Order matters: the first is the thumbnail. */
export async function readImages(values: FormDataEntryValue[]): Promise<Picture[] | null> {
  if (values.length > MAX_IMAGES) return null;
  const out: Picture[] = [];
  for (const value of values) {
    if (typeof value === "string") {
      if (!UUID.test(value)) return null;
      out.push({ id: value });
      continue;
    }
    if (!value.size || value.size > 1_500_000) return null;
    try {
      // Re-encoding drops metadata such as GPS and rejects anything that is not a real picture.
      const input = sharp(Buffer.from(await value.arrayBuffer()), { limitInputPixels: 16_000_000 });
      const { format } = await input.metadata();
      if (!["jpeg", "webp", "png"].includes(format ?? "")) return null;
      const data = await input.rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
      out.push({ data: data.toString("base64") });
    } catch {
      return null;
    }
  }
  return out;
}
