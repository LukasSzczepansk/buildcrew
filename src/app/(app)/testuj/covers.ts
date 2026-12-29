import { get } from "node:https";
import { lookup } from "node:dns";
import { BlockList, isIPv4 } from "node:net";
import { address } from "@/lib/test-url";
import sharp from "sharp";

const deny = new BlockList();
for (const cidr of [
  "0.0.0.0/8",
  "10.0.0.0/8",
  "100.64.0.0/10",
  "127.0.0.0/8",
  "169.254.0.0/16",
  "172.16.0.0/12",
  "192.0.0.0/24",
  "192.0.2.0/24",
  "192.88.99.0/24",
  "192.168.0.0/16",
  "198.18.0.0/15",
  "198.51.100.0/24",
  "203.0.113.0/24",
  "224.0.0.0/3",
  "168.63.129.16/32",
]) {
  const [ip, bits] = cidr.split("/");
  deny.addSubnet(ip, Number(bits));
}
export function publicIP(ip: string) {
  return isIPv4(ip) && !deny.check(ip);
}
type Result = { data: Buffer; url: URL };
async function download(
  url: URL,
  photo: boolean,
  signal: AbortSignal,
  hops = 0,
): Promise<Result> {
  if (
    hops > 3 ||
    url.href.length > 3000 ||
    !address(url.href) ||
    url.protocol !== "https:" ||
    signal.aborted
  )
    throw Error("URL");
  const limit = photo ? 3000000 : 384000;
  return new Promise((resolve, reject) => {
    // Validate the actual address used to open each connection, including redirects.
    const request = get(
      url,
      {
        signal,
        agent: false,
        family: 4,
        headers: {
          "User-Agent": "Buildcreww-Preview/1.0",
          Accept: photo ? "image/webp,image/jpeg,image/png" : "text/html",
        },
        lookup(host, _opts, cb) {
          lookup(host, { family: 4 }, (err, ip) => {
            if (err || !publicIP(ip)) return cb(err ?? Error("Address"), "", 4);
            cb(null, ip, 4);
          });
        },
      },
      (res) => {
        const status = res.statusCode ?? 0,
          location = res.headers.location;
        if (status >= 300 && status < 400 && location) {
          res.destroy();
          try {
            resolve(download(new URL(location, url), photo, signal, hops + 1));
          } catch (e) {
            reject(e);
          }
          return;
        }
        const mime = res.headers["content-type"]
          ?.split(";")[0]
          .trim()
          .toLowerCase();
        if (
          status !== 200 ||
          (photo
            ? !["image/jpeg", "image/png", "image/webp"].includes(mime ?? "")
            : mime !== "text/html")
        ) {
          res.destroy();
          reject(Error("Response"));
          return;
        }
        let size = 0;
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => {
          if (size + chunk.length > limit) {
            if (photo) reject(Error("Image size"));
            else
              resolve({
                url,
                data: Buffer.concat([
                  ...chunks,
                  chunk.subarray(0, limit - size),
                ]),
              });
            res.destroy();
            return;
          }
          chunks.push(chunk);
          size += chunk.length;
        });
        res.on("end", () => resolve({ url, data: Buffer.concat(chunks) }));
        res.on("error", reject);
      },
    );
    request.on("error", reject);
  });
}

export function previewURL(html: string, base: URL) {
  const tags =
    html.split(/<\/head\s*>/i, 1)[0].match(/<meta\b[^>]{1,4096}>/gi) ?? [];
  for (const tag of tags) {
    const attrs: Record<string, string> = {};
    for (const m of tag.matchAll(
      /\s([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g,
    ))
      attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4];
    if (
      !/^(og:image(:url|:secure_url)?|twitter:image(:src)?)$/i.test(
        attrs.property || attrs.name,
      ) ||
      !attrs.content
    )
      continue;
    try {
      const u = new URL(attrs.content.replace(/&amp;/gi, "&"), base);
      if (u.protocol === "https:" && address(u.href)) return u;
    } catch {
      continue;
    }
  }
  return null;
}
export async function compressCover(data: Buffer) {
  if (!data.length || data.length > 3000000) throw Error("Size");
  const input = sharp(data, { limitInputPixels: 16000000 });
  const info = await input.metadata();
  if (!["jpeg", "webp", "png"].includes(info.format ?? ""))
    throw Error("Format");
  return (
    await input
      .rotate()
      .resize(1200, 630, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer()
  ).toString("base64");
}
export async function siteCover(raw: string) {
  try {
    const u = address(raw);
    if (!u) return null;
    u.protocol = "https:";
    const signal = AbortSignal.timeout(5000);
    const page = await download(u, false, signal);
    const image = previewURL(page.data.toString("utf8"), page.url);
    if (!image) return null;
    return await compressCover((await download(image, true, signal)).data);
  } catch {
    return null;
  }
}
