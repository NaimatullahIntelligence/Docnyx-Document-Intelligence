import { createCanvas } from "@napi-rs/canvas";
import { openPdf } from "./extract";

export type RenderOptions = {
  scale?: number;
  format?: "png" | "jpeg";
  quality?: number;
};

export type RenderedPage = {
  number: number;
  buffer: Buffer;
  mime: string;
  width: number;
  height: number;
};

export async function renderPdfPages(
  data: Uint8Array,
  options: RenderOptions & { pages?: number[] } = {},
): Promise<RenderedPage[]> {
  const scale = options.scale ?? 2;
  const format = options.format ?? "png";
  const doc = await openPdf(new Uint8Array(data));
  const wanted = options.pages?.length
    ? options.pages.filter((n) => n >= 1 && n <= doc.numPages)
    : Array.from({ length: doc.numPages }, (_, i) => i + 1);

  const out: RenderedPage[] = [];

  for (const number of wanted) {
    const page = await doc.getPage(number);
    const viewport = page.getViewport({ scale });
    const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({
      canvas: canvas as unknown as HTMLCanvasElement,
      canvasContext: ctx as unknown as CanvasRenderingContext2D,
      viewport,
    }).promise;
    const mime = format === "jpeg" ? "image/jpeg" : "image/png";
    const buffer =
      format === "jpeg"
        ? await canvas.encode("jpeg", { quality: options.quality ?? 0.9 })
        : await canvas.encode("png");
    out.push({ number, buffer: Buffer.from(buffer), mime, width: canvas.width, height: canvas.height });
    page.cleanup();
  }

  await doc.cleanup();
  return out;
}
