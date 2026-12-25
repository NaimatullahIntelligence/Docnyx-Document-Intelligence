import { PDFDocument, degrees, rgb, StandardFonts } from "pdf-lib";
import { renderPdfPages } from "./render";

export class PdfError extends Error {
  constructor(message: string, readonly code: string) {
    super(message);
  }
}

async function load(bytes: Uint8Array): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(Buffer.from(bytes), { ignoreEncryption: false, updateMetadata: false });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (/encrypted|password/i.test(message)) {
      throw new PdfError("This PDF is password protected. Remove the password first, then retry.", "encrypted");
    }
    if (/invalid|structure|corrupt/i.test(message)) {
      throw new PdfError("This PDF could not be parsed. It may be damaged or incomplete.", "corrupt");
    }
    throw new PdfError(message, "parse_failed");
  }
}

function isJpeg(data: Uint8Array): boolean {
  return data[0] === 0xff && data[1] === 0xd8;
}

function isPng(data: Uint8Array): boolean {
  return data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47;
}

export async function mergePdfs(inputs: Uint8Array[]): Promise<Uint8Array> {
  const merged = await PDFDocument.create();
  for (const input of inputs) {
    const doc = await load(input);
    const pages = await merged.copyPages(doc, doc.getPageIndices());
    for (const page of pages) merged.addPage(page);
  }
  return merged.save({ useObjectStreams: true });
}

/** Parse "1-3,5,8-" style ranges into 1-based page numbers. */
export function parsePageRange(range: string, pageCount: number): number[] {
  const pages = new Set<number>();
  const parts = range.split(",").map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    if (part.includes("-")) {
      const [from, to] = part.split("-").map((p) => p.trim());
      const start = from ? parseInt(from, 10) : 1;
      const end = to ? parseInt(to, 10) : pageCount;
      if (Number.isNaN(start) || Number.isNaN(end)) continue;
      for (let i = Math.max(1, start); i <= Math.min(pageCount, end); i++) pages.add(i);
    } else {
      const n = parseInt(part, 10);
      if (!Number.isNaN(n) && n >= 1 && n <= pageCount) pages.add(n);
    }
  }
  return [...pages].sort((a, b) => a - b);
}

export async function splitPdf(bytes: Uint8Array, mode: "ranges" | "each", range = "1-"): Promise<{ name: string; data: Uint8Array }[]> {
  const doc = await load(bytes);
  const total = doc.getPageCount();
  const groups: number[][] =
    mode === "each"
      ? Array.from({ length: total }, (_, i) => [i + 1])
      : range
          .split(",")
          .map((r) => parsePageRange(r, total))
          .filter((g) => g.length > 0);

  const out: { name: string; data: Uint8Array }[] = [];
  for (let g = 0; g < groups.length; g++) {
    const sub = await PDFDocument.create();
    const pages = await sub.copyPages(doc, groups[g].map((n) => n - 1));
    for (const page of pages) sub.addPage(page);
    out.push({
      name: `docnyx-split-${g + 1}.pdf`,
      data: await sub.save({ useObjectStreams: true }),
    });
  }
  return out;
}

export async function extractPages(bytes: Uint8Array, pages: number[]): Promise<Uint8Array> {
  const doc = await load(bytes);
  const out = await PDFDocument.create();
  const copied = await out.copyPages(doc, pages.map((n) => n - 1));
  for (const page of copied) out.addPage(page);
  return out.save({ useObjectStreams: true });
}

/**
 * Remove the given 1-based pages, keeping the rest in order.
 * Throws PdfError("bad_range") for empty/out-of-range selections and
 * when every page would be removed.
 */
export async function removePages(bytes: Uint8Array, pages: number[]): Promise<Uint8Array> {
  const doc = await load(bytes);
  const total = doc.getPageCount();
  const remove = new Set(pages);
  if (remove.size === 0) throw new PdfError("Choose at least one page to remove.", "bad_range");
  for (const page of remove) {
    if (!Number.isInteger(page) || page < 1 || page > total) {
      throw new PdfError(`Page ${page} does not exist. This PDF has ${total} page(s).`, "bad_range");
    }
  }
  if (remove.size >= total) {
    throw new PdfError("You cannot remove every page. Keep at least one page.", "bad_range");
  }
  const keep = Array.from({ length: total }, (_, i) => i + 1).filter((n) => !remove.has(n));
  const out = await PDFDocument.create();
  const copied = await out.copyPages(doc, keep.map((n) => n - 1));
  for (const page of copied) out.addPage(page);
  return out.save({ useObjectStreams: true });
}

export async function rotatePdf(
  bytes: Uint8Array,
  angle: 90 | 180 | 270,
  pageNumbers?: number[],
): Promise<Uint8Array> {
  const doc = await load(bytes);
  const targets = pageNumbers?.length ? new Set(pageNumbers) : null;
  doc.getPages().forEach((page, index) => {
    if (!targets || targets.has(index + 1)) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + angle) % 360));
    }
  });
  return doc.save({ useObjectStreams: true });
}

export type CompressLevel = "light" | "balanced" | "strong";

export async function compressPdf(bytes: Uint8Array, level: CompressLevel): Promise<Uint8Array> {
  const doc = await load(bytes);
  doc.setTitle(doc.getTitle() ?? "");
  doc.setProducer("DOCNYX");
  doc.setCreator("DOCNYX");

  if (level === "light") {
    return doc.save({ useObjectStreams: true, addDefaultPage: false });
  }

  const dpi = level === "balanced" ? 110 : 80;
  const quality = level === "balanced" ? 0.72 : 0.5;
  const scale = dpi / 72;
  const rendered = await renderPdfPages(bytes, { scale, format: "jpeg", quality });

  const out = await PDFDocument.create();
  for (const page of rendered) {
    // pdf-lib's JPEG embedder ignores byteOffset; pooled Buffers
    // (small renders) must be copied to a fresh Uint8Array first.
    const image = await out.embedJpg(Uint8Array.from(page.buffer));
    const pdfPage = out.addPage([page.width / 2, page.height / 2]);
    pdfPage.drawImage(image, { x: 0, y: 0, width: page.width / 2, height: page.height / 2 });
  }
  return out.save({ useObjectStreams: true });
}

export async function addPageNumbers(
  bytes: Uint8Array,
  options: { format?: string; startAt?: number; skipFirst?: boolean } = {},
): Promise<Uint8Array> {
  const doc = await load(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const format = options.format ?? "Page {n} of {total}";
  const startAt = options.startAt ?? 1;
  const total = doc.getPageCount();

  doc.getPages().forEach((page, index) => {
    if (options.skipFirst && index === 0) return;
    const label = format
      .replace("{n}", String(index + startAt))
      .replace("{total}", String(total + startAt - 1))
      .replace("{page}", String(index + 1));
    const size = 10;
    const width = font.widthOfTextAtSize(label, size);
    const { width: pw, height: ph } = page.getSize();
    page.drawText(label, {
      x: (pw - width) / 2,
      y: ph / 2 > 0 ? 24 : 24,
      size,
      font,
      color: rgb(0.25, 0.25, 0.25),
    });
  });

  return doc.save({ useObjectStreams: true });
}

export async function addWatermark(
  bytes: Uint8Array,
  text: string,
  options: { opacity?: number; fontSize?: number; rotation?: number } = {},
): Promise<Uint8Array> {
  const doc = await load(bytes);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const size = options.fontSize ?? 42;
  const opacity = options.opacity ?? 0.15;
  const rotation = degrees(options.rotation ?? 45);

  doc.getPages().forEach((page) => {
    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(text, size);
    page.drawText(text, {
      x: (width - textWidth) / 2,
      y: height / 2,
      size,
      font,
      color: rgb(0.5, 0.5, 0.5),
      opacity,
      rotate: rotation,
    });
  });

  return doc.save({ useObjectStreams: true });
}

export async function imagesToPdf(
  files: { name: string; data: Uint8Array }[],
  options: { pageSize?: "fit" | "a4" | "letter"; margin?: number; orientation?: "auto" | "portrait" | "landscape" } = {},
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const margin = options.margin ?? 0;
  const A4: [number, number] = [595.28, 841.89];
  const LETTER: [number, number] = [612, 792];

  for (const file of files) {
    let image;
    if (isPng(file.data)) image = await doc.embedPng(Uint8Array.from(file.data));
    else if (isJpeg(file.data)) image = await doc.embedJpg(Uint8Array.from(file.data));
    else throw new PdfError(`${file.name}: unsupported image format. Use JPG or PNG.`, "bad_image");

    const pageSize = options.pageSize ?? "fit";
    let width: number;
    let height: number;
    if (pageSize === "fit") {
      width = image.width + margin * 2;
      height = image.height + margin * 2;
    } else {
      const base = pageSize === "a4" ? A4 : LETTER;
      const landscape = options.orientation === "landscape" || (options.orientation !== "portrait" && image.width > image.height);
      width = landscape ? base[1] : base[0];
      height = landscape ? base[0] : base[1];
    }

    const page = doc.addPage([width, height]);
    const maxW = width - margin * 2;
    const maxH = height - margin * 2;
    const scale = Math.min(maxW / image.width, maxH / image.height);
    const drawW = image.width * scale;
    const drawH = image.height * scale;
    page.drawImage(image, { x: (width - drawW) / 2, y: (height - drawH) / 2, width: drawW, height: drawH });
  }

  return doc.save({ useObjectStreams: true });
}

export async function removeMetadata(bytes: Uint8Array): Promise<Uint8Array> {
  const doc = await load(bytes);
  doc.setTitle("");
  doc.setAuthor("");
  doc.setSubject("");
  doc.setKeywords([]);
  doc.setProducer("DOCNYX");
  doc.setCreator("DOCNYX");
  doc.setCreationDate(new Date(0));
  doc.setModificationDate(new Date(0));
  return doc.save({ useObjectStreams: true });
}


/** Crop every page by margins in points (72pt = 1 inch). */
export async function cropPdf(
  bytes: Uint8Array,
  margins: { top: number; right: number; bottom: number; left: number },
): Promise<Uint8Array> {
  const doc = await load(bytes);
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const x = Math.max(0, margins.left);
    const y = Math.max(0, margins.bottom);
    const w = width - x - Math.max(0, margins.right);
    const h = height - y - Math.max(0, margins.top);
    if (w < 36 || h < 36) {
      throw new PdfError("Crop margins are too large for this page size. Reduce the margins and retry.", "bad_crop");
    }
    page.setCropBox(x, y, w, h);
    page.setMediaBox(x, y, w, h);
  }
  return doc.save({ useObjectStreams: true });
}

/** Reorder pages into the given 1-based order; every page exactly once. */
export async function reorderPages(bytes: Uint8Array, order: number[]): Promise<Uint8Array> {
  const doc = await load(bytes);
  const total = doc.getPageCount();
  const seen = new Set(order);
  if (order.length !== total || seen.size !== total || order.some((n) => n < 1 || n > total)) {
    throw new PdfError(`Page order must list every page exactly once. This PDF has ${total} page(s); example for 3 pages: 3,1,2.`, "bad_range");
  }
  const out = await PDFDocument.create();
  const copied = await out.copyPages(doc, order.map((n) => n - 1));
  for (const page of copied) out.addPage(page);
  return out.save({ useObjectStreams: true });
}

export type PdfMetadata = { title: string; author: string; subject: string; keywords: string };

/** Read document metadata; empty string when a field is not set. */
export async function readPdfMetadata(bytes: Uint8Array): Promise<PdfMetadata> {
  const doc = await load(bytes);
  return {
    title: doc.getTitle() ?? "",
    author: doc.getAuthor() ?? "",
    subject: doc.getSubject() ?? "",
    keywords: doc.getKeywords() ?? "",
  };
}

/** Set document metadata fields that are provided (non-empty). */
export async function writePdfMetadata(bytes: Uint8Array, meta: Partial<PdfMetadata>): Promise<Uint8Array> {
  const doc = await load(bytes);
  if (meta.title) doc.setTitle(meta.title.slice(0, 300));
  if (meta.author) doc.setAuthor(meta.author.slice(0, 300));
  if (meta.subject) doc.setSubject(meta.subject.slice(0, 500));
  if (meta.keywords) doc.setKeywords(meta.keywords.split(",").map((k) => k.trim()).filter(Boolean).slice(0, 20));
  doc.setModificationDate(new Date());
  return doc.save({ useObjectStreams: true });
}

/**
 * Stamp a typed signature (name + optional date line) at the bottom-right
 * of the chosen page (default: last page). This is a visual signature
 * stamp, not a cryptographic digital signature — the tool copy says so.
 */
export async function signPdf(
  bytes: Uint8Array,
  signature: string,
  options: { page?: number; dateLine?: string } = {},
): Promise<Uint8Array> {
  const doc = await load(bytes);
  const total = doc.getPageCount();
  const pageNumber = options.page && options.page > 0 ? options.page : total;
  if (pageNumber > total) {
    throw new PdfError(`Page ${pageNumber} does not exist. This PDF has ${total} page(s).`, "bad_range");
  }
  const page = doc.getPage(pageNumber - 1);
  const { width } = page.getSize();
  const script = await doc.embedFont(StandardFonts.TimesRomanItalic);
  const small = await doc.embedFont(StandardFonts.Helvetica);
  const name = signature.slice(0, 80);
  const nameWidth = script.widthOfTextAtSize(name, 20);
  const x = Math.max(48, width - 48 - nameWidth);
  page.drawText(name, { x, y: 84, size: 20, font: script, color: rgb(0.1, 0.15, 0.45) });
  page.drawLine({ start: { x, y: 76 }, end: { x: width - 48, y: 76 }, thickness: 0.7, color: rgb(0.4, 0.45, 0.55) });
  const caption = options.dateLine ? `Signed: ${options.dateLine.slice(0, 60)}` : "Signature";
  page.drawText(caption, { x, y: 62, size: 8.5, font: small, color: rgb(0.4, 0.45, 0.55) });
  return doc.save({ useObjectStreams: true });
}

const PAGE_SIZES: Record<string, [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
  a5: [419.53, 595.28],
};

/** Scale every page to a standard size, preserving orientation. */
export async function resizePages(bytes: Uint8Array, sizeKey: string): Promise<Uint8Array> {
  const target = PAGE_SIZES[sizeKey.toLowerCase()];
  if (!target) throw new PdfError("Choose a page size: A4, Letter or A5.", "bad_size");
  const doc = await load(bytes);
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const landscape = width > height;
    const [tw, th] = landscape ? [target[1], target[0]] : target;
    page.scaleContent(tw / width, th / height);
    page.setSize(tw, th);
  }
  return doc.save({ useObjectStreams: true });
}

/** List fillable form field names in a PDF. */
export async function listFormFields(bytes: Uint8Array): Promise<string[]> {
  const doc = await load(bytes);
  return doc.getForm().getFields().map((field) => field.getName());
}

/**
 * Fill AcroForm text fields from "Field Name = value" lines.
 * Unknown field names are reported, never silently ignored.
 */
export async function fillPdfForm(
  bytes: Uint8Array,
  values: Record<string, string>,
  flatten = false,
): Promise<{ data: Uint8Array; filled: string[]; unknown: string[] }> {
  const doc = await load(bytes);
  const form = doc.getForm();
  const filled: string[] = [];
  const unknown: string[] = [];
  for (const [name, value] of Object.entries(values)) {
    try {
      form.getTextField(name).setText(value.slice(0, 500));
      filled.push(name);
    } catch {
      unknown.push(name);
    }
  }
  if (filled.length === 0) {
    const available = form.getFields().map((field) => field.getName());
    throw new PdfError(
      available.length
        ? `No matching form fields. This PDF has: ${available.slice(0, 12).join(", ")}.`
        : "This PDF has no fillable form fields.",
      "no_fields",
    );
  }
  if (flatten) form.flatten();
  return { data: await doc.save({ useObjectStreams: true }), filled, unknown };
}

/** Flatten form fields into the page content. */
export async function flattenPdf(bytes: Uint8Array): Promise<Uint8Array> {
  const doc = await load(bytes);
  const form = doc.getForm();
  if (form.getFields().length === 0) {
    throw new PdfError("This PDF has no form fields to flatten.", "no_fields");
  }
  form.flatten();
  return doc.save({ useObjectStreams: true });
}

/**
 * Repair a damaged-but-loadable PDF by re-saving it with a clean
 * structure. Truly corrupt files still fail with a clean error.
 */
export async function repairPdf(bytes: Uint8Array): Promise<Uint8Array> {
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(Buffer.from(bytes), { ignoreEncryption: false, updateMetadata: false, throwOnInvalidObject: false });
  } catch {
    throw new PdfError("This PDF is too damaged to repair. It could not be opened at all.", "corrupt");
  }
  const out = await PDFDocument.create();
  const pages = await out.copyPages(doc, doc.getPageIndices());
  for (const page of pages) out.addPage(page);
  return out.save({ useObjectStreams: true });
}

/**
 * Convert a PDF to grayscale by rendering each page and re-embedding it
 * as a grayscale image. Honest limit: text becomes an image (no longer
 * selectable/searchable) — the tool copy and warning say so.
 */
export async function grayscalePdf(bytes: Uint8Array): Promise<Uint8Array> {
  const { default: sharp } = await import("sharp");
  const rendered = await renderPdfPages(bytes, { scale: 2 });
  if (rendered.length === 0) throw new PdfError("This PDF has no pages to convert.", "empty");
  const out = await PDFDocument.create();
  for (const page of rendered) {
    const gray = await sharp(page.buffer).grayscale().png().toBuffer();
    const image = await out.embedPng(Uint8Array.from(gray));
    const pdfPage = out.addPage([page.width, page.height]);
    pdfPage.drawImage(image, { x: 0, y: 0, width: page.width, height: page.height });
  }
  return out.save({ useObjectStreams: true });
}
