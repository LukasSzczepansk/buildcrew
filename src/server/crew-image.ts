import "server-only";
const WEBP_PREFIX = "data:image/webp;base64,";

const MAX_IMAGE_BYTES = 475 * 1024;

const MAX_EDGE = 1800;
const MIN_EDGE = 120;

type LaunchImageInput = { dataUrl: string };
type ValidatedLaunchImage = { base64: string; byteSize: number; width: number; height: number };
type ImageValidationResult = { ok: true; image: ValidatedLaunchImage } | { ok: false; error: string };
function readWebpDimensions(buffer: Buffer) {
  if (
    buffer.length < 30 ||
    buffer.toString("ascii", 0, 4) !== "RIFF" ||
    buffer.toString("ascii", 8, 12) !== "WEBP"
  )
    return null;
  const chunk = buffer.toString("ascii", 12, 16);
  if (chunk === "VP8X")
    return {
      width: 1 + buffer[24] + (buffer[25] << 8) + (buffer[26] << 16),
      height: 1 + buffer[27] + (buffer[28] << 8) + (buffer[29] << 16),
    };
  if (chunk === "VP8L") {
    const b1 = buffer[21],
      b2 = buffer[22],
      b3 = buffer[23],
      b4 = buffer[24];
    return {
      width: 1 + (((b2 & 0x3f) << 8) | b1),
      height: 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6)),
    };
  }
  if (chunk === "VP8 " && buffer[23] === 0x9d && buffer[24] === 0x01 && buffer[25] === 0x2a)
    return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff };
  return null;
}

export function validateImage(input: LaunchImageInput): ImageValidationResult {
  if (!input.dataUrl.startsWith(WEBP_PREFIX)) return { ok: false, error: "Nieprawidłowy format obrazu." };
  const base64 = input.dataUrl.slice(WEBP_PREFIX.length);
  if (!/^[A-Za-z0-9+/=]+$/.test(base64)) return { ok: false, error: "Nieprawidłowe dane obrazu." };
  let bytes: Buffer;
  try {
    bytes = Buffer.from(base64, "base64");
  } catch {
    return { ok: false, error: "Nie udało się odczytać obrazu." };
  }
  if (bytes.length < 256 || bytes.length > MAX_IMAGE_BYTES) {
    return { ok: false, error: "Obraz po kompresji jest zbyt duży lub nieprawidłowy." };
  }
  const dimensions = readWebpDimensions(bytes);
  if (!dimensions) return { ok: false, error: "Nie udało się zweryfikować obrazu." };
  if (
    Math.min(dimensions.width, dimensions.height) < MIN_EDGE ||
    Math.max(dimensions.width, dimensions.height) > MAX_EDGE
  ) {
    return { ok: false, error: "Wymiary obrazu są poza dozwolonym zakresem." };
  }
  return {
    ok: true,
    image: { base64, byteSize: bytes.length, ...dimensions },
  };
}
