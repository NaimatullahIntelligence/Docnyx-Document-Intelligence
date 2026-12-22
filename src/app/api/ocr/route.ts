import { renderPdfPages } from "@/lib/pdf/render";
import { extractPdf } from "@/lib/pdf/extract";
import {
  normalizeOcrLanguage,
  ocrImage,
  ocrPage,
  type OcrParagraph,
} from "@/lib/ocr";
import { preprocessImage } from "@/lib/ocr/preprocess";
import { buildOcrDocx } from "@/lib/ocr/docx";
import { buildSearchablePdf, type SearchablePageInput } from "@/lib/pdf/searchable";
import { base64, decodeFiles, jsonResponse, type IncomingFile } from "@/lib/server/files";

export const runtime = "nodejs";
export const maxDuration = 300;

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const QUALITY_DPI: Record<string, number> = {
  standard: 200,
  high: 300,
  maximum: 400,
};

type OcrRequest = {
  op: string;
  files?: IncomingFile[];
  options?: Record<string, unknown>;
};

type DocumentPage = {
  number: number;
  text: string;
  confidence: number;
  paragraphs: OcrParagraph[];
};

function resolveDpi(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(150, Math.min(400, Math.round(value)));
  }
  if (typeof value === "string" && value in QUALITY_DPI) return QUALITY_DPI[value];
  return QUALITY_DPI.high;
}

export async function POST(request: Request) {
  const started = Date.now();

  let body: OcrRequest;
  try {
    body = (await request.json()) as OcrRequest;
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  try {
    const files = decodeFiles(body.files);
    const lang = normalizeOcrLanguage(body.options?.lang, body.options?.extraLang);
    const enhance = body.options?.enhance !== false;
    const deskew = body.options?.deskew !== false;
    const upscale = body.options?.upscale !== false;

    const documentPages: DocumentPage[] = [];
    const responsePages: { number: number; text: string; confidence: number }[] = [];
    const warnings: string[] = [];
    const preprocessing: Record<string, unknown>[] = [];

    if (body.op === "ocrImage") {
      for (const [index, file] of files.entries()) {
        const source = Buffer.from(file.data);
        const prepared = enhance
          ? await preprocessImage(source, { binarize: false, deskew, upscale })
          : null;
        const input = prepared ? prepared.buffer : source;
        const result = await ocrImage(input, lang);
        const page: DocumentPage = {
          number: index + 1,
          text: result.text,
          confidence: result.confidence,
          paragraphs: result.paragraphs,
        };
        documentPages.push(page);
        responsePages.push({
          number: page.number,
          text: page.text,
          confidence: page.confidence,
        });
        if (prepared) {
          preprocessing.push({
            file: file.name,
            grayscale: prepared.stats.grayscale,
            deskewed: prepared.stats.deskewed,
            skewAngle: prepared.stats.skewAngle,
            contrastGain: prepared.stats.contrastGain,
            width: prepared.width,
            height: prepared.height,
          });
        }
      }

      const docx = await buildOcrDocx(documentPages, { title: files[0].name });
      const text = documentPages
        .map((page) => `--- Page ${page.number} ---\n${page.text.trim()}`)
        .join("\n\n");
      const averageConfidence =
        documentPages.length > 0
          ? documentPages.reduce((acc, page) => acc + page.confidence, 0) / documentPages.length
          : 0;

      if (averageConfidence < 70) {
        warnings.push(
          "The average OCR confidence is below 70%. Low-quality scans, handwriting and unusual fonts reduce accuracy — review the extracted text before relying on it.",
        );
      }

      return jsonResponse({
        ok: true,
        op: body.op,
        result: {
          pages: responsePages,
          averageConfidence: Number(averageConfidence.toFixed(1)),
          characters: text.length,
          preprocessing,
          language: lang,
          editableDocx: true,
        },
        files: [
          { name: "docnyx-ocr.docx", mime: DOCX_MIME, data: base64(docx) },
          { name: "docnyx-ocr.txt", mime: "text/plain", data: base64(new TextEncoder().encode(text)) },
        ],
        warnings,
        timingMs: Date.now() - started,
      });
    } else if (body.op === "ocrPdf") {
      const dpi = resolveDpi(body.options?.quality);
      const existing = await extractPdf(files[0].data).catch(() => null);
      const nativeTextPages = new Set(
        (existing?.pages ?? [])
          .filter((page) => page.text.replace(/\s+/g, "").length > 5)
          .map((page) => page.number),
      );

      const rendered = await renderPdfPages(files[0].data, { dpi, format: "png" });

      const searchablePages: SearchablePageInput[] = [];

      for (const page of rendered) {
        const prepared = enhance
          ? await preprocessImage(page.buffer, { binarize: false, deskew })
          : null;
        const input = prepared ? prepared.buffer : page.buffer;
        const result = await ocrPage(input, page.number, lang);
        const documentPage: DocumentPage = {
          number: page.number,
          text: result.text,
          confidence: result.confidence,
          paragraphs: result.paragraphs,
        };
        documentPages.push(documentPage);
        responsePages.push({
          number: documentPage.number,
          text: documentPage.text,
          confidence: documentPage.confidence,
        });
        searchablePages.push({
          number: page.number,
          words: result.words,
          text: result.text,
          hasText: nativeTextPages.has(page.number),
          viewportTransform: page.viewportTransform,
          scale: dpi / 72,
          deskew:
            prepared && prepared.stats.deskewed
              ? {
                  angle: prepared.stats.skewAngle,
                  width: prepared.width,
                  height: prepared.height,
                }
              : undefined,
        });
        if (prepared) {
          preprocessing.push({
            page: page.number,
            grayscale: prepared.stats.grayscale,
            deskewed: prepared.stats.deskewed,
            skewAngle: prepared.stats.skewAngle,
            contrastGain: prepared.stats.contrastGain,
          });
        }
      }

      const searchable = await buildSearchablePdf(files[0].data, searchablePages, {
        scale: dpi / 72,
        title: files[0].name,
      });
      const docx = await buildOcrDocx(documentPages, { title: files[0].name });
      const text = documentPages
        .map((page) => `--- Page ${page.number} ---\n${page.text.trim()}`)
        .join("\n\n");

      const averageConfidence =
        documentPages.length > 0
          ? documentPages.reduce((acc, page) => acc + page.confidence, 0) / documentPages.length
          : 0;

      if (averageConfidence < 70) {
        warnings.push(
          "The average OCR confidence is below 70%. Low-quality scans, handwriting and unusual fonts reduce accuracy — review the extracted text before relying on it.",
        );
      }

      return jsonResponse({
        ok: true,
        op: body.op,
        result: {
          pages: responsePages,
          averageConfidence: Number(averageConfidence.toFixed(1)),
          characters: text.length,
          preprocessing,
          language: lang,
          dpi,
          searchablePdf: true,
          editableDocx: true,
        },
        files: [
          { name: "docnyx-searchable.pdf", mime: "application/pdf", data: base64(searchable) },
          { name: "docnyx-ocr.docx", mime: DOCX_MIME, data: base64(docx) },
          { name: "docnyx-ocr.txt", mime: "text/plain", data: base64(new TextEncoder().encode(text)) },
        ],
        warnings,
        timingMs: Date.now() - started,
      });
    } else {
      return jsonResponse({ ok: false, error: `Unknown operation "${body.op}".` }, 400);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "OCR failed.";
    return jsonResponse({ ok: false, error: message, timingMs: Date.now() - started }, 500);
  }
}
