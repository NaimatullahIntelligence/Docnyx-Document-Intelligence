import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import type { OcrPageResult } from "@/lib/ocr";

export type Matrix6 = [number, number, number, number, number, number];

export type SearchablePageInput = {
  number: number;
  words: OcrPageResult["words"];
  text: string;
  /** True when the page already has an embedded text layer that should be kept as-is. */
  hasText?: boolean;
  /** pdf.js viewport transform [a,b,c,d,e,f] used to render the page for OCR. */
  viewportTransform?: Matrix6;
  /** Render scale fallback when no viewport transform is available. */
  scale?: number;
  /** Deskew rotation applied to the OCR image before recognition. */
  deskew?: { angle: number; width: number; height: number };
};

type InverseMatrix = {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
};

/**
 * Inverts a pdf.js viewport transform. The forward transform maps PDF user
 * space to rendered pixels:
 *   x' = a*x + c*y + e
 *   y' = b*x + d*y + f
 * The inverse maps a point in rendered pixels back into PDF user space.
 */
function invertTransform([a, b, c, d, e, f]: Matrix6): InverseMatrix | null {
  const det = a * d - b * c;
  if (!Number.isFinite(det) || Math.abs(det) < 1e-9) return null;
  return {
    a: d / det,
    b: -b / det,
    c: -c / det,
    d: a / det,
    e: (c * f - d * e) / det,
    f: (b * e - a * f) / det,
  };
}

/**
 * Adds an invisible OCR text layer to an existing PDF so the original pages,
 * images, colours, fonts and resolution stay untouched. Only the recognised
 * words are appended to each page as transparent text positioned over the
 * corresponding scan. Pages with an existing text layer are left alone so the
 * original text stays authoritative.
 */
export async function buildSearchablePdf(
  source: Uint8Array,
  pages: SearchablePageInput[],
  options: { scale?: number; title?: string } = {},
): Promise<Uint8Array> {
  const targets = pages.filter((page) => !page.hasText && page.words.length > 0);
  if (targets.length === 0) return source;

  const doc = await PDFDocument.load(source, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pageCount = doc.getPageCount();
  const fallbackScale = options.scale ?? 2;

  for (const input of targets) {
    if (input.number < 1 || input.number > pageCount) continue;
    const pdfPage = doc.getPage(input.number - 1);

    const inverse = input.viewportTransform ? invertTransform(input.viewportTransform) : null;
    const pageSize = pdfPage.getSize();
    const transformScale = input.viewportTransform
      ? Math.hypot(input.viewportTransform[0], input.viewportTransform[1])
      : fallbackScale;
    const pixelsToPoints = transformScale > 0 ? 1 / transformScale : 1 / fallbackScale;

    const deskew = input.deskew;
    const toRenderedPixels = (px: number, py: number): [number, number] => {
      if (!deskew) return [px, py];
      // Inverse of the rotation used by preprocessImage's rotateCanvas().
      const radians = (-deskew.angle * Math.PI) / 180;
      const cos = Math.cos(radians);
      const sin = Math.sin(radians);
      const tx = (deskew.width / 2) * (1 - cos) + (deskew.height / 2) * sin;
      const ty = -(deskew.width / 2) * sin + (deskew.height / 2) * (1 - cos);
      const dx = px - tx;
      const dy = py - ty;
      return [dx * cos + dy * sin, -dx * sin + dy * cos];
    };

    const mapToPdf = (px: number, py: number): [number, number] => {
      const [sx, sy] = toRenderedPixels(px, py);
      if (inverse) {
        return [
          inverse.a * sx + inverse.c * sy + inverse.e,
          inverse.b * sx + inverse.d * sy + inverse.f,
        ];
      }
      const scale = input.scale ?? fallbackScale;
      return [sx / scale, pageSize.height - sy / scale];
    };

    for (const word of input.words) {
      const text = word.text?.trim();
      if (!text || word.confidence < 30) continue;

      const { x0, y0, x1, y1 } = word.bbox;
      const boxWidth = x1 - x0;
      const boxHeight = y1 - y0;
      if (boxWidth <= 0 || boxHeight <= 0) continue;

      const [x, y] = mapToPdf(x0, y1);
      const [nextX, nextY] = mapToPdf(x0 + 1, y1);
      // The OCR baseline runs along +x in rendered pixels; map that direction
      // into PDF user space so rotated and deskewed pages stay aligned.
      const rotation = (Math.atan2(nextY - y, nextX - x) * 180) / Math.PI;

      const size = boxHeight * pixelsToPoints;
      if (!Number.isFinite(size) || size <= 0.4 || size > 72) continue;
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;

      try {
        pdfPage.drawText(text, {
          x,
          y,
          size,
          font,
          color: rgb(0, 0, 0),
          opacity: 0,
          rotate: degrees(rotation),
        });
      } catch {
        // Standard fonts cannot encode some scripts (for example Arabic); the
        // original page still carries the visible content, so the word is
        // skipped rather than corrupting the page.
      }
    }
  }

  if (options.title && !doc.getTitle()) {
    doc.setTitle(options.title);
  }

  return doc.save({ useObjectStreams: true });
}
