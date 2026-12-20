import { extractPdf } from "@/lib/pdf/extract";
import { renderPdfPages } from "@/lib/pdf/render";
import { pdfToDocx, pdfToHtml } from "@/lib/pdf/docx";
import { pdfToWorkbook, textToCsv } from "@/lib/pdf/xlsx";
import { docxToPdf } from "@/lib/pdf/docx2pdf";
import {
  addPageNumbers,
  addWatermark,
  compressPdf,
  extractPages,
  imagesToPdf,
  mergePdfs,
  parsePageRange,
  rotatePdf,
  splitPdf,
  PdfError,
} from "@/lib/pdf/ops";
import { base64, decodeFiles, jsonResponse, type IncomingFile } from "@/lib/server/files";

export const runtime = "nodejs";
export const maxDuration = 120;

type ConvertRequest = {
  op: string;
  files?: IncomingFile[];
  options?: Record<string, unknown>;
};

type OutputFile = { name: string; mime: string; data: string };

function str(options: Record<string, unknown> | undefined, key: string, fallback = ""): string {
  const value = options?.[key];
  return typeof value === "string" ? value : fallback;
}

function num(options: Record<string, unknown> | undefined, key: string, fallback: number): number {
  const value = Number(options?.[key]);
  return Number.isFinite(value) ? value : fallback;
}

export async function POST(request: Request) {
  const started = Date.now();
  let body: ConvertRequest;

  try {
    body = (await request.json()) as ConvertRequest;
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  try {
    const files = decodeFiles(body.files);
    const options = body.options ?? {};
    const outputs: OutputFile[] = [];
    const warnings: string[] = [];
    let meta: Record<string, unknown> = {};

    switch (body.op) {
      case "pdfToDocx": {
        const pdf = await extractPdf(files[0].data);
        if (!pdf.hasText) warnings.push("No embedded text layer was found — this looks like a scanned PDF. Use the OCR tool instead.");
        outputs.push({ name: "docnyx-document.docx", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", data: base64(await pdfToDocx(pdf)) });
        meta = { pages: pdf.pageCount, fidelity: pdf.hasText ? "text-layer" : "limited" };
        break;
      }
      case "pdfToXlsx": {
        const pdf = await extractPdf(files[0].data);
        outputs.push({ name: "docnyx-tables.xlsx", mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", data: base64(pdfToWorkbook(pdf)) });
        meta = { pages: pdf.pageCount };
        break;
      }
      case "pdfToText": {
        const pdf = await extractPdf(files[0].data);
        const text = pdf.pages.map((p) => `--- Page ${p.number} ---\n${p.text}`).join("\n\n");
        outputs.push({ name: "docnyx-text.txt", mime: "text/plain", data: base64(new TextEncoder().encode(text)) });
        meta = { pages: pdf.pageCount, characters: text.length, hasText: pdf.hasText };
        if (!pdf.hasText) warnings.push("No embedded text layer was found — this looks like a scanned PDF. Use the OCR tool instead.");
        break;
      }
      case "pdfToHtml": {
        const pdf = await extractPdf(files[0].data);
        outputs.push({ name: "docnyx-document.html", mime: "text/html", data: base64(new TextEncoder().encode(pdfToHtml(pdf))) });
        meta = { pages: pdf.pageCount };
        break;
      }
      case "pdfToCsv": {
        const pdf = await extractPdf(files[0].data);
        outputs.push({ name: "docnyx-text.csv", mime: "text/csv", data: base64(new TextEncoder().encode(textToCsv(pdf))) });
        meta = { pages: pdf.pageCount };
        break;
      }
      case "pdfToImages": {
        const format = str(options, "format", "png") === "jpeg" ? "jpeg" : "png";
        const scale = num(options, "scale", 2);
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
            pageSize: (str(options, "pageSize", "fit") as "fit" | "a4" | "letter"),
            orientation: (str(options, "orientation", "auto") as "auto" | "portrait" | "landscape"),
            margin: num(options, "margin", 0),
          },
        );
        outputs.push({ name: "docnyx-images.pdf", mime: "application/pdf", data: base64(pdf) });
        meta = { pages: files.length };
        break;
      }
      case "docxToPdf": {
        const { pdf, paragraphs } = await docxToPdf(files[0].data);
        outputs.push({ name: "docnyx-document.pdf", mime: "application/pdf", data: base64(pdf) });
        warnings.push("DOCX to PDF keeps text and paragraph order; original fonts, columns and images are simplified.");
        meta = { paragraphs };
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
        const mode = str(options, "mode", "ranges") === "each" ? "each" : "ranges";
        const parts = await splitPdf(files[0].data, mode, str(options, "range", "1-"));
        if (parts.length === 0) throw new PdfError("The page range did not match any page.", "bad_range");
        for (const part of parts) outputs.push({ name: part.name, mime: "application/pdf", data: base64(part.data) });
        meta = { parts: parts.length };
        break;
      }
      case "compressPdf": {
        const level = (str(options, "level", "light") as "light" | "balanced" | "strong");
        const before = files[0].data.byteLength;
        let pdf = await compressPdf(files[0].data, level);
        if (level !== "light" && pdf.byteLength >= before) {
          warnings.push(
            "Re-encoding did not make this file smaller (it is already optimised or text-based), so the original file was returned unchanged.",
          );
          pdf = files[0].data;
        }
        const after = pdf.byteLength;
        if (level !== "light") warnings.push("Image-based compression converts page content to images. Text stays readable but is no longer selectable.");
        outputs.push({ name: "docnyx-compressed.pdf", mime: "application/pdf", data: base64(pdf) });
        meta = {
          sizeBefore: before,
          sizeAfter: after,
          reduction: before ? Math.round((1 - after / before) * 100) : 0,
        };
        break;
      }
      case "rotatePdf": {
        const angle = Number(str(options, "angle", "90")) as 90 | 180 | 270;
        const range = str(options, "pages", "").trim();
        const pageCount = (await extractPdf(files[0].data)).pageCount;
        const pages = range ? parsePageRange(range, pageCount) : undefined;
        const pdf = await rotatePdf(files[0].data, angle, pages);
        outputs.push({ name: "docnyx-rotated.pdf", mime: "application/pdf", data: base64(pdf) });
        meta = { rotated: pages?.length ?? pageCount };
        break;
      }
      case "extractPages": {
        const pageCount = (await extractPdf(files[0].data)).pageCount;
        const pages = parsePageRange(str(options, "pages", "1"), pageCount);
        if (pages.length === 0) throw new PdfError("The page range did not match any page.", "bad_range");
        const pdf = await extractPages(files[0].data, pages);
        outputs.push({ name: "docnyx-pages.pdf", mime: "application/pdf", data: base64(pdf) });
        meta = { pages: pages.length };
        break;
      }
      case "addPageNumbers": {
        const pdf = await addPageNumbers(files[0].data, {
          format: str(options, "format", "Page {n} of {total}"),
          startAt: num(options, "startAt", 1),
          skipFirst: Boolean(options?.skipFirst),
        });
        outputs.push({ name: "docnyx-numbered.pdf", mime: "application/pdf", data: base64(pdf) });
        meta = {};
        break;
      }
      case "addWatermark": {
        const text = str(options, "text", "CONFIDENTIAL").slice(0, 60);
        const pdf = await addWatermark(files[0].data, text, {
          opacity: num(options, "opacity", 0.15),
          fontSize: num(options, "fontSize", 42),
        });
        outputs.push({ name: "docnyx-watermarked.pdf", mime: "application/pdf", data: base64(pdf) });
        meta = {};
        break;
      }
      default:
        return jsonResponse({ ok: false, error: `Unknown operation "${body.op}".` }, 400);
    }

    return jsonResponse({
      ok: true,
      op: body.op,
      files: outputs,
      warnings,
      meta,
      timingMs: Date.now() - started,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Processing failed.";
    const status = error instanceof PdfError ? 422 : 500;
    return jsonResponse({ ok: false, error: message, timingMs: Date.now() - started }, status);
  }
}
