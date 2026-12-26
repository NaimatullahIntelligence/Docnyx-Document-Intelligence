import { extractPdf } from "@/lib/pdf/extract";
import { editPdfText, redactPdfText } from "@/lib/pdf/edit";
import { renderPdfPages } from "@/lib/pdf/render";
import { pdfToDocx, pdfToHtml } from "@/lib/pdf/docx";
import { pdfToWorkbook, textToCsv } from "@/lib/pdf/xlsx";
import { detectTables } from "@/lib/pdf/tables";
import { extractPdfImages } from "@/lib/pdf/images";
import { docxToPdf } from "@/lib/pdf/docx2pdf";
import {
  addPageNumbers,
  addWatermark,
  compressPdf,
  cropPdf,
  extractPages,
  fillPdfForm,
  flattenPdf,
  grayscalePdf,
  imagesToPdf,
  mergePdfs,
  parsePageRange,
  readPdfMetadata,
  removePages,
  repairPdf,
  reorderPages,
  resizePages,
  rotatePdf,
  signPdf,
  splitPdf,
  writePdfMetadata,
  PdfError,
} from "@/lib/pdf/ops";
import { protectPdf, unlockPdf } from "@/lib/pdf/protect";
import { pdfToPptx } from "@/lib/pdf/to-pptx";
import { excelToPdf } from "@/lib/sheets/to-pdf";
import { base64, clientInputError, type DecodedFile } from "@/lib/server/files";
import { operationCacheKey, operationResultBytes, withResultCache } from "@/lib/server/result-cache";
import { envInt } from "@/lib/server/env";
import { assertPageBudget } from "@/lib/server/limits";

export type OutputFile = { name: string; mime: string; data: string };

export type OperationResult = {
  outputs: OutputFile[];
  warnings: string[];
  meta: Record<string, unknown>;
  /** True when the result came from the in-process result cache. */
  cached?: boolean;
};

export function optStr(options: Record<string, unknown> | undefined, key: string, fallback = ""): string {
  const value = options?.[key];
  return typeof value === "string" ? value : fallback;
}

export function optNum(options: Record<string, unknown> | undefined, key: string, fallback: number): number {
  const value = Number(options?.[key]);
  return Number.isFinite(value) ? value : fallback;
}

/**
 * Every document operation lives here so that the single-file route and the
 * batch route share exactly the same behaviour and quality reporting.
 *
 * Deterministic results are cached in-process (bounded LRU) so a retry or a
 * duplicate request does not redo the expensive work. The cache key covers the
 * operation, its options and the input bytes.
 */
export async function runOperation(
  op: string,
  files: DecodedFile[],
  options: Record<string, unknown> = {},
): Promise<OperationResult> {
  // Password operations are never cached: no unlocked output or
  // password-derived key is kept in process memory.
  if (op === "protectPdf" || op === "unlockPdf") {
    return executeOperation(op, files, options);
  }
  const key = operationCacheKey(op, files, options);
  try {
    const { value, cached } = await withResultCache(
      key,
      () => executeOperation(op, files, options),
      operationResultBytes,
    );
    return cached ? { ...value, cached: true } : value;
  } catch (error) {
    // A damaged/unsupported input file is a client error (422), not a
    // server fault: parser libraries throw raw messages that must not
    // leak as a 500. Genuine server errors keep their identity.
    if (error instanceof PdfError) throw error;
    const client = clientInputError(error);
    if (client) throw new PdfError(client.message, "corrupt");
    throw error;
  }
}

async function executeOperation(
  op: string,
  files: DecodedFile[],
  options: Record<string, unknown> = {},
): Promise<OperationResult> {
  const outputs: OutputFile[] = [];
  const warnings: string[] = [];
  let meta: Record<string, unknown> = {};

  switch (op) {
    case "pdfToDocx": {
      const pdf = await extractPdf(files[0].data, { fontTraits: true });
      if (!pdf.hasText) {
        warnings.push(
          "No embedded text layer was found — scanned pages were embedded as page images so the Word file matches the PDF. Run the OCR tool to also make their text editable.",
        );
      }
      outputs.push({
        name: "docnyx-document.docx",
        mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        data: base64(await pdfToDocx(pdf, { data: files[0].data })),
      });
      const tablesDetected = detectTables(pdf.pages).length;
      const imagesPlaced = files[0].data
        ? [...(await extractPdfImages(files[0].data).catch(() => new Map())).values()]
            .reduce((count, list) => count + list.length, 0)
        : 0;
      meta = {
        pages: pdf.pageCount,
        fidelity: pdf.hasText ? "Editable text + images" : "Page images (scanned)",
        textLines: pdf.pages.reduce((count, page) => count + page.lines.length, 0),
        imagesPlaced,
        tablesDetected,
      };
      break;
    }
    case "pdfToXlsx": {
      const pdf = await extractPdf(files[0].data);
      const tables = detectTables(pdf.pages);
      outputs.push({
        name: "docnyx-tables.xlsx",
        mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        data: base64(await pdfToWorkbook(pdf, tables)),
      });
      meta = { pages: pdf.pageCount, tables: tables.length };
      if (tables.length === 0) {
        warnings.push(
          "No table structure was detected, so the workbook contains one row per extracted text line. Numbers inside detected tables are typed as real Excel numbers.",
        );
      }
      break;
    }
    case "pdfToText": {
      const pdf = await extractPdf(files[0].data);
      const text = pdf.pages.map((p) => `--- Page ${p.number} ---\n${p.text}`).join("\n\n");
      outputs.push({
        name: "docnyx-text.txt",
        mime: "text/plain",
        data: base64(new TextEncoder().encode(text)),
      });
      meta = { pages: pdf.pageCount, characters: text.length, hasText: pdf.hasText };
      if (!pdf.hasText) {
        warnings.push(
          "No embedded text layer was found — this looks like a scanned PDF. Use the OCR tool instead.",
        );
      }
      break;
    }
    case "pdfToHtml": {
      const pdf = await extractPdf(files[0].data);
      outputs.push({
        name: "docnyx-document.html",
        mime: "text/html",
        data: base64(new TextEncoder().encode(pdfToHtml(pdf))),
      });
      meta = { pages: pdf.pageCount };
      break;
    }
    case "pdfToCsv": {
      const pdf = await extractPdf(files[0].data);
      const tables = detectTables(pdf.pages);
      outputs.push({
        name: "docnyx-text.csv",
        mime: "text/csv",
        data: base64(new TextEncoder().encode(textToCsv(pdf, tables))),
      });
      meta = { pages: pdf.pageCount, tables: tables.length };
      break;
    }
    case "pdfToImages": {
      const format = optStr(options, "format", "png") === "jpeg" ? "jpeg" : "png";
      const scale = Math.min(4, Math.max(0.5, optNum(options, "scale", 2)));
      const pageCount = (await extractPdf(files[0].data)).pageCount;
      assertPageBudget(pageCount, envInt("PDF_TO_IMAGES_MAX_PAGES", 100), "PDF-to-image");
      const pages = await renderPdfPages(files[0].data, { scale, format });
      for (const page of pages) {
        outputs.push({
          name: `docnyx-page-${String(page.number).padStart(3, "0")}.${format === "jpeg" ? "jpg" : "png"}`,
          mime: page.mime,
          data: base64(page.buffer),
        });
      }
      meta = { pages: pages.length, resolution: Math.round(scale * 72) };
      break;
    }
    case "imagesToPdf": {
      const pdf = await imagesToPdf(
        files.map((file) => ({ name: file.name, data: file.data })),
        {
          pageSize: optStr(options, "pageSize", "fit") as "fit" | "a4" | "letter",
          orientation: optStr(options, "orientation", "auto") as "auto" | "portrait" | "landscape",
          margin: optNum(options, "margin", 0),
        },
      );
      outputs.push({ name: "docnyx-images.pdf", mime: "application/pdf", data: base64(pdf) });
      meta = { pages: files.length };
      break;
    }
    case "docxToPdf": {
      const { pdf, paragraphs, images, tables } = await docxToPdf(files[0].data);
      outputs.push({ name: "docnyx-document.pdf", mime: "application/pdf", data: base64(pdf) });
      warnings.push(
        "Headings, inline styling, lists, tables and images are kept; exact original fonts, multi-column layouts and page breaks are approximated.",
      );
      meta = { paragraphs, images, tables };
      break;
    }
    case "mergePdf": {
      if (files.length < 2) throw new PdfError("Select at least two PDF files to merge.", "not_enough_files");
      const pdf = await mergePdfs(files.map((file) => file.data));
      outputs.push({ name: "docnyx-merged.pdf", mime: "application/pdf", data: base64(pdf) });
      meta = { files: files.length };
      break;
    }
    case "splitPdf": {
      const mode = optStr(options, "mode", "ranges") === "each" ? "each" : "ranges";
      const parts = await splitPdf(files[0].data, mode, optStr(options, "range", "1-"));
      if (parts.length === 0) throw new PdfError("The page range did not match any page.", "bad_range");
      for (const part of parts) {
        outputs.push({ name: part.name, mime: "application/pdf", data: base64(part.data) });
      }
      meta = { parts: parts.length };
      break;
    }
    case "compressPdf": {
      const level = optStr(options, "level", "light") as "light" | "balanced" | "strong";
      const before = files[0].data.byteLength;
      let pdf = await compressPdf(files[0].data, level);
      if (level !== "light" && pdf.byteLength >= before) {
        warnings.push(
          "Re-encoding did not make this file smaller (it is already optimised or text-based), so the original file was returned unchanged.",
        );
        pdf = files[0].data;
      }
      const after = pdf.byteLength;
      if (level !== "light") {
        warnings.push(
          "Image-based compression converts page content to images. Text stays readable but is no longer selectable.",
        );
      }
      outputs.push({ name: "docnyx-compressed.pdf", mime: "application/pdf", data: base64(pdf) });
      meta = {
        sizeBefore: before,
        sizeAfter: after,
        reduction: before ? Math.round((1 - after / before) * 100) : 0,
      };
      break;
    }
    case "rotatePdf": {
      const angle = Number(optStr(options, "angle", "90")) as 90 | 180 | 270;
      const range = optStr(options, "pages", "").trim();
      const pageCount = (await extractPdf(files[0].data)).pageCount;
      const pages = range ? parsePageRange(range, pageCount) : undefined;
      const pdf = await rotatePdf(files[0].data, angle, pages);
      outputs.push({ name: "docnyx-rotated.pdf", mime: "application/pdf", data: base64(pdf) });
      meta = { rotated: pages?.length ?? pageCount };
      break;
    }
    case "extractPages": {
      const pageCount = (await extractPdf(files[0].data)).pageCount;
      const pages = parsePageRange(optStr(options, "pages", "1"), pageCount);
      if (pages.length === 0) throw new PdfError("The page range did not match any page.", "bad_range");
      const pdf = await extractPages(files[0].data, pages);
      outputs.push({ name: "docnyx-pages.pdf", mime: "application/pdf", data: base64(pdf) });
      meta = { pages: pages.length };
      break;
    }
    case "removePages": {
      const pageCount = (await extractPdf(files[0].data)).pageCount;
      const raw = optStr(options, "pages", "").trim();
      if (!raw) throw new PdfError("Choose at least one page to remove.", "bad_range");
      // Strict parse: a typo'd page number must fail loudly, not be ignored.
      const pages = parsePageRange(raw, pageCount);
      const requested = raw.split(",").map((part) => part.trim()).filter(Boolean);
      const validToken = (token: string) => {
        const match = /^(\d+)(?:-(\d+))?$/.exec(token);
        if (!match) return false;
        const from = Number(match[1]);
        const to = match[2] ? Number(match[2]) : from;
        return from >= 1 && to <= pageCount && from <= to;
      };
      if (pages.length === 0 || !requested.every(validToken)) {
        throw new PdfError(`Invalid page selection. This PDF has ${pageCount} page(s); use numbers like 2 or ranges like 3-5.`, "bad_range");
      }
      const pdf = await removePages(files[0].data, pages);
      outputs.push({ name: "docnyx-removed-pages.pdf", mime: "application/pdf", data: base64(pdf) });
      meta = { removed: pages.length, remaining: pageCount - pages.length };
      break;
    }
    case "addPageNumbers": {
      const pdf = await addPageNumbers(files[0].data, {
        format: optStr(options, "format", "Page {n} of {total}"),
        startAt: optNum(options, "startAt", 1),
        skipFirst: Boolean(options.skipFirst),
      });
      outputs.push({ name: "docnyx-numbered.pdf", mime: "application/pdf", data: base64(pdf) });
      break;
    }
    case "addWatermark": {
      const text = optStr(options, "text", "CONFIDENTIAL").slice(0, 60);
      const pdf = await addWatermark(files[0].data, text, {
        opacity: optNum(options, "opacity", 0.15),
        fontSize: optNum(options, "fontSize", 42),
      });
      outputs.push({ name: "docnyx-watermarked.pdf", mime: "application/pdf", data: base64(pdf) });
      break;
    }
    case "cropPdf": {
      const margin = (key: string) => {
        const value = optNum(options, key, 36);
        if (!Number.isFinite(value) || value < 0 || value > 2000) throw new PdfError("Crop margins must be between 0 and 2000 points.", "bad_crop");
        return value;
      };
      const pdf = await cropPdf(files[0].data, { top: margin("top"), right: margin("right"), bottom: margin("bottom"), left: margin("left") });
      outputs.push({ name: "docnyx-cropped.pdf", mime: "application/pdf", data: base64(pdf) });
      break;
    }
    case "reorderPages": {
      const raw = optStr(options, "order", "").trim();
      const order = raw.split(",").map((part) => Number(part.trim()));
      if (!raw || order.some((n) => !Number.isInteger(n))) {
        throw new PdfError("Enter the new page order as numbers, for example 3,1,2.", "bad_range");
      }
      const pdf = await reorderPages(files[0].data, order);
      outputs.push({ name: "docnyx-reordered.pdf", mime: "application/pdf", data: base64(pdf) });
      meta = { pages: order.length };
      break;
    }
    case "pdfMetadata": {
      const before = await readPdfMetadata(files[0].data);
      const pdf = await writePdfMetadata(files[0].data, {
        title: optStr(options, "title").trim() || undefined,
        author: optStr(options, "author").trim() || undefined,
        subject: optStr(options, "subject").trim() || undefined,
        keywords: optStr(options, "keywords").trim() || undefined,
      });
      outputs.push({ name: "docnyx-metadata.pdf", mime: "application/pdf", data: base64(pdf) });
      meta = { before };
      break;
    }
    case "signPdf": {
      const signature = optStr(options, "signature").trim();
      if (!signature) throw new PdfError("Type your name to sign the document.", "bad_signature");
      const pdf = await signPdf(files[0].data, signature, {
        page: optNum(options, "page", 0),
        dateLine: optStr(options, "dateLine").trim() || undefined,
      });
      outputs.push({ name: "docnyx-signed.pdf", mime: "application/pdf", data: base64(pdf) });
      break;
    }
    case "resizePages": {
      const pdf = await resizePages(files[0].data, optStr(options, "size", "a4"));
      outputs.push({ name: "docnyx-resized.pdf", mime: "application/pdf", data: base64(pdf) });
      break;
    }
    case "editPdfText": {
      const find = optStr(options, "find");
      const replace = optStr(options, "replace");
      const edited = await editPdfText(files[0].data, find, replace);
      outputs.push({ name: "docnyx-edited.pdf", mime: "application/pdf", data: base64(edited.data) });
      meta = { replacements: edited.replacements };
      warnings.push("Cover-and-replace edit: original text is covered visually, not securely removed. Do not use for sensitive redaction.");
      break;
    }
    case "fillPdfForm": {
      const values: Record<string, string> = {};
      for (const line of optStr(options, "values").split("\n")) {
        const eq = line.indexOf("=");
        if (eq > 0) values[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
      }
      if (Object.keys(values).length === 0) throw new PdfError("Enter one field per line as Field Name = value.", "no_fields");
      const result = await fillPdfForm(files[0].data, values, Boolean(options.flatten));
      outputs.push({ name: "docnyx-filled.pdf", mime: "application/pdf", data: base64(result.data) });
      meta = { filled: result.filled, unknown: result.unknown };
      if (result.unknown.length) warnings.push(`Unknown fields ignored: ${result.unknown.join(", ")}`);
      break;
    }
    case "flattenPdf": {
      const pdf = await flattenPdf(files[0].data);
      outputs.push({ name: "docnyx-flattened.pdf", mime: "application/pdf", data: base64(pdf) });
      break;
    }
    case "repairPdf": {
      const pdf = await repairPdf(files[0].data);
      outputs.push({ name: "docnyx-repaired.pdf", mime: "application/pdf", data: base64(pdf) });
      break;
    }
    case "redactPdfText": {
      const redacted = await redactPdfText(files[0].data, optStr(options, "find"));
      outputs.push({ name: "docnyx-redacted.pdf", mime: "application/pdf", data: base64(redacted.data) });
      meta = { redactions: redacted.redactions };
      warnings.push("Visual cover only: the covered text remains in the file and can be extracted. This is not secure redaction.");
      break;
    }
    case "grayscalePdf": {
      const pdf = await grayscalePdf(files[0].data);
      outputs.push({ name: "docnyx-grayscale.pdf", mime: "application/pdf", data: base64(pdf) });
      warnings.push("Pages were rendered as grayscale images; text is no longer selectable or searchable.");
      break;
    }
    case "protectPdf": {
      const pdf = await protectPdf(files[0].data, optStr(options, "password"));
      outputs.push({ name: "docnyx-protected.pdf", mime: "application/pdf", data: base64(pdf) });
      meta = { encryption: "AES-256" };
      break;
    }
    case "unlockPdf": {
      const pdf = await unlockPdf(files[0].data, optStr(options, "password"));
      outputs.push({ name: "docnyx-unlocked.pdf", mime: "application/pdf", data: base64(pdf) });
      break;
    }
    case "excelToPdf": {
      const result = await excelToPdf(files[0].data, files[0].name);
      outputs.push({ name: "docnyx-spreadsheet.pdf", mime: "application/pdf", data: base64(result.data) });
      meta = { sheets: result.sheets, rows: result.rows };
      warnings.push("Table layout conversion: values and text are kept, cell fills, charts and exact column widths are not copied.");
      break;
    }
    case "pdfToPptx": {
      const pdf = await extractPdf(files[0].data);
      const result = await pdfToPptx(pdf);
      outputs.push({
        name: "docnyx-presentation.pptx",
        mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        data: base64(result.data),
      });
      meta = { pages: pdf.pageCount, slides: result.slides };
      warnings.push("Structured slides: text was rebuilt as clean slides, not a pixel-perfect copy of the page design.");
      break;
    }
    default:
      throw new PdfError(`Unknown operation "${op}".`, "unknown_op");
  }

  return { outputs, warnings, meta };
}

/** Operations that accept a single file only. */
export const SINGLE_FILE_OPS = new Set([
  "pdfToDocx",
  "pdfToXlsx",
  "pdfToText",
  "pdfToHtml",
  "pdfToCsv",
  "pdfToImages",
  "imagesToPdf",
  "docxToPdf",
  "splitPdf",
  "compressPdf",
  "rotatePdf",
  "extractPages",
  "addPageNumbers",
  "addWatermark",
]);

/**
 * Rough CPU/memory weight of an operation. The bounded queue uses this so one
 * heavy conversion cannot run alongside another on a small VM.
 */
export function operationWeight(op: string): number {
  switch (op) {
    case "pdfToDocx":
    case "docxToPdf":
    case "pdfToImages":
    case "compressPdf":
    case "imagesToPdf":
      return 2;
    default:
      return 1;
  }
}
