import { createCanvas } from "@napi-rs/canvas";
import { openPdf } from "./extract";

export type RenderOptions = {
  scale?: number;
  /** Target render resolution in dots per inch. Overrides `scale` when set. */
  dpi?: number;
  /** Extra clockwise rotation per page number, on top of the page's own rotation. */
  rotationOffsets?: Record<number, number>;
  format?: "png" | "jpeg";
  quality?: number;
};

export type RenderedPage = {
  number: number;
  buffer: Buffer;
  mime: string;
  width: number;
  height: number;
  /** pdf.js viewport transform [a,b,c,d,e,f] mapping PDF user space to rendered pixels. */
  viewportTransform: [number, number, number, number, number, number];
};

/**
 * Render pages lazily, one at a time. Callers that need to keep peak memory low
 * (OCR, image export) should consume this instead of `renderPdfPages`, which
 * holds every rendered bitmap in memory at once.
 */
export async function* renderPdfPageStream(
  data: Uint8Array,
  options: RenderOptions & { pages?: number[] } = {},
): AsyncGenerator<RenderedPage> {
  const format = options.format ?? "png";
  const doc = await openPdf(new Uint8Array(data));
  try {
    const wanted = options.pages?.length
      ? options.pages.filter((n) => n >= 1 && n <= doc.numPages)
      : Array.from({ length: doc.numPages }, (_, i) => i + 1);

    for (const number of wanted) {
      const page = await doc.getPage(number);
      try {
        let scale = options.dpi
          ? options.dpi / 72
          : Math.min(4, Math.max(0.5, options.scale ?? 2));
        const offset = options.rotationOffsets?.[number] ?? 0;
        const rotation = ((((page.rotate ?? 0) + offset) % 360) + 360) % 360;
        if (options.dpi) {
          // Keep very large pages within a manageable pixel budget.
          const base = page.getViewport({ scale: 1, rotation });
          const longest = Math.max(base.width, base.height);
          if (longest > 0 && longest * scale > 5000) scale = 5000 / longest;
        }
        const viewport = page.getViewport({ scale, rotation });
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
        const transform = viewport.transform;
        yield {
          number,
          buffer: Buffer.from(buffer),
          mime,
          width: canvas.width,
          height: canvas.height,
          viewportTransform: [
            transform[0],
            transform[1],
            transform[2],
            transform[3],
            transform[4],
            transform[5],
          ],
        };
      } finally {
        page.cleanup();
      }
    }
  } finally {
    await doc.cleanup();
  }
}

/** Convenience wrapper that collects every page. Prefer the stream for large files. */
export async function renderPdfPages(
  data: Uint8Array,
  options: RenderOptions & { pages?: number[] } = {},
): Promise<RenderedPage[]> {
  const out: RenderedPage[] = [];
  for await (const page of renderPdfPageStream(data, options)) out.push(page);
  return out;
}
