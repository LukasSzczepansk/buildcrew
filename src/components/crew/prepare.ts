const MAX_SOURCE = 10 * 1024 * 1024;
const MAX_OUTPUT = 475 * 1024;
function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
function canvasToWebp(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Nie udało się przygotować obrazu."))),
      "image/webp",
      quality,
    ),
  );
}
async function loadImage(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.decoding = "async";
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}
export async function prepareImage(file: File) {
  if (!file.type.startsWith("image/") || file.size > MAX_SOURCE)
    throw new Error("Obraz jest nieprawidłowy albo ma więcej niż 10 MB.");
  const image = await loadImage(file);
  const scale = Math.min(1, 1800 / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(120, Math.round(image.naturalWidth * scale));
  const height = Math.max(120, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Nie udało się przygotować obrazu.");
  ctx.drawImage(image, 0, 0, width, height);
  let quality = 0.82;
  let blob = await canvasToWebp(canvas, quality);
  while (blob.size > MAX_OUTPUT && quality > 0.42) {
    quality -= 0.08;
    blob = await canvasToWebp(canvas, quality);
  }
  if (blob.size > MAX_OUTPUT) throw new Error("Nie udało się wystarczająco skompresować obrazu.");
  return { dataUrl: await blobToDataUrl(blob), preview: URL.createObjectURL(blob) };
}
