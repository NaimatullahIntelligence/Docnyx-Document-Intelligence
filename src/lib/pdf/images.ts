import { createCanvas } from "@napi-rs/canvas";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { openPdf } from "./extract";
import { classifyImageRole, type ImageRole } from "./mixed";

export type PdfImage = {
  page: number;
  /** PNG bytes at a sane maximum resolution. */
  data: Buffer;
  width: number;
  height: number;
  /** Placement on the page in display points, origin top-left. */
  left: number;
  top: number;
  displayWidth: number;
  displayHeight: number;
  /** Fraction of the page area covered by the image. */
  areaRatio: number;
  /** Geometric/visual role: logo, stamp, signature or figure. */
  role?: ImageRole;
  /** Mean saturation of opaque pixels, 0-1 (0 for grayscale/bitmap images). */
  meanSat?: number;
  /** Fraction of opaque pixels with noticeable colour. */
  coloredFrac?: number;
};

const OPS = (pdfjs as unknown as { OPS: Record<string, number> }).OPS;

type Matrix = [number, number, number, number, number, number];
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

function multiply(m: Matrix, n: Matrix): Matrix {
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
  ];
}

function apply(m: Matrix, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

function decodeToRgba(
  width: number,
  height: number,
  kind: number,
  data: Uint8ClampedArray,
): Uint8ClampedArray | null {
  const rgba = new Uint8ClampedArray(width * height * 4);
  // Refuse partially decoded bitmaps instead of embedding corrupted crops.
  const components = kind === 3 ? 4 : kind === 2 ? 3 : 0;
  if (components > 0 && data.length < width * height * components) return null;
  if (kind === 3 || data.length === width * height * 4) {
    rgba.set(data.subarray(0, rgba.length));
    return rgba;
  }
  if (kind === 2 || data.length === width * height * 3) {
    // p walks the RGBA destination, so it must run to width*height*4, not to
    // the pixel count — otherwise only the first quarter of the image is
    // filled and the rest turns transparent/black.
    for (let i = 0, p = 0; p < width * height * 4; i += 3, p += 4) {
      rgba[p] = data[i];
      rgba[p + 1] = data[i + 1];
      rgba[p + 2] = data[i + 2];
      rgba[p + 3] = 255;
    }
    return rgba;
  }
  if (kind === 1 || data.length >= Math.ceil(width / 8) * height) {
    const rowBytes = Math.ceil(width / 8);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const byte = data[y * rowBytes + (x >> 3)] ?? 0;
        const bit = (byte >> (7 - (x & 7))) & 1;
        const value = bit ? 0 : 255;
        const p = (y * width + x) * 4;
        rgba[p] = value;
        rgba[p + 1] = value;
        rgba[p + 2] = value;
        rgba[p + 3] = 255;
      }
    }
    return rgba;
  }
  return null;
}

/**
 * Cheap colour summary used to tell stamp ink apart from black signature ink.
 * Grayscale and bitmap images have no colour, which is the honest default.
 */
function colourStats(
  kind: number,
  data: Uint8ClampedArray,
  width: number,
  height: number,
): { meanSat: number; coloredFrac: number } {
  const components = kind === 3 ? 4 : kind === 2 ? 3 : 0;
  const total = width * height;
  if (components === 0 || total === 0) return { meanSat: 0, coloredFrac: 0 };
  const step = Math.max(1, Math.floor(total / 150_000));
  let samples = 0;
  let saturation = 0;
  let coloured = 0;
  for (let pixel = 0; pixel < total; pixel += step) {
    const p = pixel * components;
    if (components === 4 && data[p + 3] < 20) continue;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : (max - min) / max;
    saturation += sat;
    if (sat > 0.25 && max > 40) coloured += 1;
    samples += 1;
  }
  if (samples === 0) return { meanSat: 0, coloredFrac: 0 };
  return { meanSat: saturation / samples, coloredFrac: coloured / samples };
}

async function encodePng(
  width: number,
  height: number,
  kind: number,
  data: Uint8ClampedArray,
): Promise<{ buffer: Buffer; width: number; height: number } | null> {
  const rgba = decodeToRgba(width, height, kind, data);
  if (!rgba) return null;

  const maxDimension = 1800;
  const scale = Math.max(width, height) > maxDimension ? maxDimension / Math.max(width, height) : 1;
  const targetWidth = Math.max(1, Math.round(width * scale));
  const targetHeight = Math.max(1, Math.round(height * scale));

  const source = createCanvas(width, height);
  const sourceCtx = source.getContext("2d");
  const imageData = sourceCtx.createImageData(width, height);
  imageData.data.set(rgba);
  sourceCtx.putImageData(imageData, 0, 0);

  const canvas = scale === 1 ? source : createCanvas(targetWidth, targetHeight);
  if (scale !== 1) {
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, targetWidth, targetHeight);
  }
  const encoded = await canvas.encode("png");
  return { buffer: Buffer.from(encoded), width: targetWidth, height: targetHeight };
}

function resolveObject(page: { objs: { get: (id: string, callback?: (data: unknown) => void, error?: (reason: unknown) => void) => unknown } }, id: string): Promise<unknown> {
  try {
    return Promise.resolve(page.objs.get(id));
  } catch {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Timed out resolving image ${id}`)), 8000);
      try {
        page.objs.get(
          id,
          (data) => {
            clearTimeout(timer);
            resolve(data);
          },
          (reason) => {
            clearTimeout(timer);
            reject(reason);
          },
        );
      } catch (error) {
        clearTimeout(timer);
        reject(error);
      }
    });
  }
}

/**
 * Extracts raster images from a PDF with their page placement. Scanned pages
 * surface as one large image; logos, photos and stamps come through too.
 */
export async function extractPdfImages(
  data: Uint8Array,
  pages?: number[],
): Promise<Map<number, PdfImage[]>> {
  const result = new Map<number, PdfImage[]>();
  const doc = await openPdf(data);
  const wanted = pages?.length
    ? pages.filter((number) => number >= 1 && number <= doc.numPages)
    : Array.from({ length: doc.numPages }, (_, index) => index + 1);

  try {
    for (const number of wanted) {
      const page = await doc.getPage(number);
      const viewport = page.getViewport({ scale: 1 });
      const operatorList = await page.getOperatorList();
      const images: PdfImage[] = [];
      const seen = new Set<string>();
      let transform: Matrix = IDENTITY;
      const stack: Matrix[] = [];

      for (let index = 0; index < operatorList.fnArray.length; index++) {
        const fn = operatorList.fnArray[index];
        const args = operatorList.argsArray[index] as unknown[];

        if (fn === OPS.save) {
          stack.push(transform);
        } else if (fn === OPS.restore) {
          transform = stack.pop() ?? IDENTITY;
        } else if (fn === OPS.transform) {
          transform = multiply(transform, args as Matrix);
        } else if (fn === OPS.paintFormXObjectBegin) {
          stack.push(transform);
          const matrix = args?.[0] as Matrix | undefined;
          if (Array.isArray(matrix) && matrix.length === 6) {
            transform = multiply(transform, matrix as Matrix);
          }
        } else if (fn === OPS.paintFormXObjectEnd) {
          transform = stack.pop() ?? IDENTITY;
        } else if (fn === OPS.paintImageXObject || fn === OPS.paintImageXObjectRepeat) {
          const id = String(args[0]);
          if (seen.has(id)) continue;
          seen.add(id);

          const corners = [
            apply(transform, 0, 0),
            apply(transform, 1, 0),
            apply(transform, 0, 1),
            apply(transform, 1, 1),
          ].map(([x, y]) => {
            const [px, py] = apply(
              viewport.transform as unknown as Matrix,
              x,
              y,
            );
            return [px, py] as [number, number];
          });
          const xs = corners.map(([x]) => x);
          const ys = corners.map(([, y]) => y);
          const left = Math.min(...xs);
          const top = Math.min(...ys);
          const displayWidth = Math.max(...xs) - left;
          const displayHeight = Math.max(...ys) - top;
          const areaRatio = (displayWidth * displayHeight) / (viewport.width * viewport.height);
          if (displayWidth < 18 || displayHeight < 12 || areaRatio < 0.0012) continue;

          const object = (await resolveObject(page as never, id)) as {
            width?: number;
            height?: number;
            kind?: number;
            data?: Uint8ClampedArray;
          } | null;
          if (!object?.width || !object?.height || !object.data) continue;

          const encoded = await encodePng(
            object.width,
            object.height,
            object.kind ?? 0,
            object.data,
          );
          if (!encoded) continue;

          const stats = colourStats(object.kind ?? 0, object.data, object.width, object.height);
          images.push({
            page: number,
            data: encoded.buffer,
            width: encoded.width,
            height: encoded.height,
            left,
            top,
            displayWidth,
            displayHeight,
            areaRatio,
            ...stats,
            role: classifyImageRole(
              { left, top, displayWidth, displayHeight, areaRatio, ...stats },
              { width: viewport.width, height: viewport.height },
            ),
          });
        } else if (fn === OPS.paintInlineImageXObject) {
          const object = args?.[0] as {
            width?: number;
            height?: number;
            kind?: number;
            data?: Uint8ClampedArray;
          } | null;
          if (!object?.width || !object?.height || !object.data) continue;
          const corners = [
            apply(transform, 0, 0),
            apply(transform, 1, 0),
            apply(transform, 0, 1),
            apply(transform, 1, 1),
          ].map(([x, y]) => {
            const [px, py] = apply(viewport.transform as unknown as Matrix, x, y);
            return [px, py] as [number, number];
          });
          const xs = corners.map(([x]) => x);
          const ys = corners.map(([, y]) => y);
          const left = Math.min(...xs);
          const top = Math.min(...ys);
          const displayWidth = Math.max(...xs) - left;
          const displayHeight = Math.max(...ys) - top;
          const areaRatio = (displayWidth * displayHeight) / (viewport.width * viewport.height);
          if (displayWidth < 18 || displayHeight < 12 || areaRatio < 0.0012) continue;

          const encoded = await encodePng(
            object.width,
            object.height,
            object.kind ?? 0,
            object.data,
          );
          if (!encoded) continue;
          const stats = colourStats(object.kind ?? 0, object.data, object.width, object.height);
          images.push({
            page: number,
            data: encoded.buffer,
            width: encoded.width,
            height: encoded.height,
            left,
            top,
            displayWidth,
            displayHeight,
            areaRatio,
            ...stats,
            role: classifyImageRole(
              { left, top, displayWidth, displayHeight, areaRatio, ...stats },
              { width: viewport.width, height: viewport.height },
            ),
          });
        }
      }

      if (images.length > 0) {
        images.sort((a, b) => b.areaRatio - a.areaRatio);
        result.set(number, images.slice(0, 20));
      }
      page.cleanup();
    }
  } finally {
    await doc.cleanup().catch(() => {});
  }

  return result;
}
