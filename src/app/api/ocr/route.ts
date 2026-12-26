import { renderPdfPages, renderPdfPageStream, type RenderedPage } from "@/lib/pdf/render";
import { extractPdf, openPdf } from "@/lib/pdf/extract";
import { extractPdfImages, type PdfImage } from "@/lib/pdf/images";
import {
  detectPage,
  resolvePageLanguage,
  type OcrDetection,
  type OcrParagraph,
  type OcrWord,
} from "@/lib/ocr";
import {
  analyzeImageQuality,
  prepareDetectionImage,
  rotateImageBuffer,
  type ImageQuality,
} from "@/lib/ocr/analyze";
import { recognizeAdaptive, type AdaptiveRecognition } from "@/lib/ocr/recognize";
import { aiOcrConfigured, recognizeWithVision } from "@/lib/ocr/ai";
import { detectPageMarks, summarizeMarks, type DetectedMark } from "@/lib/ocr/marks";
import { alphanumericCount, assessNativeText } from "@/lib/ocr/text";
import { buildOcrDocx } from "@/lib/ocr/docx";
import {
  buildOcrCsv,
  buildOcrHtml,
  buildOcrJson,
  buildOcrMarkdown,
  buildOcrXlsx,
  exportTableCount,
  type OcrExportPage,
} from "@/lib/ocr/exports";
import { buildSearchablePdf, type SearchablePageInput } from "@/lib/pdf/searchable";
import { base64, decodeFiles, jsonResponse, type IncomingFile, UploadError, clientInputError } from "@/lib/server/files";
import { consumeAiBudget, enforceRateLimit, processingRule } from "@/lib/server/rate-limit";
import {
  assertFileCount,
  assertPageBudget,
  BusyError,
  LimitError,
  processingLimits,
  withProcessingSlot,
} from "@/lib/server/limits";
import { enforcePlanLimit } from "@/lib/server/plan-limits";
import { PlanLimitError } from "@/lib/billing/enforcement";

export const runtime = "nodejs";
export const maxDuration = 300;

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const QUALITY_DPI: Record<string, number> = {
  standard: 200,
  high: 300,
  maximum: 400,
};

const ROTATIONS = [0, 90, 180, 270];
/** Below this confidence other orientations are tried and the best kept. */
const ROTATION_RETRY_CONFIDENCE = 58;

type OcrRequest = {
  op: string;
  files?: IncomingFile[];
  options?: Record<string, unknown>;
};

type PageEngine = "tesseract" | "ai" | "native";

type DocumentPage = {
  number: number;
  text: string;
  confidence: number;
  paragraphs: OcrParagraph[];
  source: "native" | "ocr";
  engine: PageEngine;
  words: OcrWord[];
  tables?: string[][][];
  /** Stamps and signatures found in the page raster (OCR-only pages). */
  marks?: DetectedMark[];
  width?: number;
  height?: number;
  language?: string;
  rotation?: number;
};

type PreprocessStats = {
  grayscale: boolean;
  binarized: boolean;
  deskewed: boolean;
  skewAngle: number;
  contrastGain: number;
};

const NO_STATS: PreprocessStats = {
  grayscale: false,
  binarized: false,
  deskewed: false,
  skewAngle: 0,
  contrastGain: 1,
};

function resolveDpi(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(150, Math.min(400, Math.round(value)));
  }
  if (typeof value === "string" && value in QUALITY_DPI) return QUALITY_DPI[value];
  return QUALITY_DPI.high;
}

function summarizeLanguage(languages: string[]): string {
  const unique = Array.from(new Set(languages.filter(Boolean)));
  if (unique.length === 0) return "eng";
  return unique.length === 1 ? unique[0] : "mixed";
}

function exportPages(pages: DocumentPage[]): OcrExportPage[] {
  return pages.map((page) => ({
    number: page.number,
    text: page.text,
    confidence: page.confidence,
    source: page.source,
    paragraphs: page.paragraphs,
    words: page.words,
    tables: page.tables,
    marks: page.marks,
    width: page.width,
    height: page.height,
    language: page.language,
  }));
}

function pageQuality(quality: ImageQuality): Record<string, unknown> {
  return {
    brightness: quality.brightness,
    contrast: quality.contrast,
    sharpness: quality.sharpness,
    noise: quality.noise,
    lowContrast: quality.lowContrast,
    noisy: quality.noisy,
    blurred: quality.blurred,
  };
}

function scoreRecognition(result: { confidence: number; text: string }): number {
  return result.confidence + Math.min(6, alphanumericCount(result.text) / 80);
}

/** Local OCR below this quality is escalated to the optional vision model. */
const AI_ESCALATION_CONFIDENCE = 80;

function shouldEscalate(result: { confidence: number; text: string }): boolean {
  return result.confidence < AI_ESCALATION_CONFIDENCE || alphanumericCount(result.text) < 20;
}

function aiParagraphs(text: string): OcrParagraph[] {
  return text
    .split(/\n\s*\n/)
    .map((block) => block.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean)
    .map((block) => ({ text: block, confidence: 0, lines: [] }));
}

function encodeText(value: string): string {
  return base64(new TextEncoder().encode(value));
}

/**
 * Keeps rendered page images for the editable Word export, but stops once the
 * configured byte budget is reached so a 50-page 300 dpi scan cannot balloon
 * the DOCX (or the process) without limit.
 */
function makeImageKeeper(maxBytes: number) {
  const omitted: number[] = [];
  let used = 0;
  return {
    omitted,
    used: () => used,
    keep(map: Map<number, { data: Buffer }[]>, number: number, images: { data: Buffer }[]) {
      const size = images.reduce((total, image) => total + image.data.byteLength, 0);
      if (images.length === 0) return;
      if (used + size > maxBytes) {
        omitted.push(number);
        return;
      }
      used += size;
      map.set(number, images);
    },
  };
}

export async function POST(request: Request) {
  const started = Date.now();

  const limited = enforceRateLimit(request, processingRule("ocr"));
  if (limited) return limited;

  let body: OcrRequest;
  try {
    body = (await request.json()) as OcrRequest;
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  try {
    await enforcePlanLimit("ocrPages", 1);
    return await withProcessingSlot(2, body.op, async () => {
    const files = decodeFiles(body.files);
    const requestedLanguage = body.options?.lang ?? "auto";
    const extraLang = body.options?.extraLang;
    const autoLanguage =
      typeof requestedLanguage !== "string" || requestedLanguage.trim().toLowerCase() === "auto";
    const enhance = body.options?.enhance !== false;
    const deskew = body.options?.deskew !== false;
    const upscale = body.options?.upscale !== false;
    const autoRotate = body.options?.autoRotate !== false;
    const embedImages = body.options?.embedImages !== false;
    const aiMode: "off" | "auto" | "force" =
      body.options?.aiMode === "force"
        ? "force"
        : body.options?.aiMode === "off"
          ? "off"
          : body.options?.ai === true
            ? "auto"
            : "off";
    const aiRequested = aiMode !== "off";

    const warnings: string[] = [];
    const preprocessing: Record<string, unknown>[] = [];
    const aiAvailable = aiRequested && aiOcrConfigured();
    if (aiRequested && !aiAvailable) {
      warnings.push(
        "AI vision OCR is enabled but no AI provider is configured, so the built-in OCR was used. Set AI_PROVIDER and AI_API_KEY to turn it on.",
      );
    }
    if (aiAvailable) {
      const aiLimited = consumeAiBudget();
      if (aiLimited) return aiLimited;
    }
    let aiPages = 0;
    const aiFailures: number[] = [];

    if (body.op === "ocrImage") {
      const limits = processingLimits();
      assertFileCount(files.length, limits.ocrMaxFiles, "OCR image");
      const documentPages: DocumentPage[] = [];
      const pageImages = new Map<number, { data: Buffer }[]>();
      const images = makeImageKeeper(limits.embedImageMaxBytes);

      for (const [index, file] of files.entries()) {
        const source = Buffer.from(file.data);

        let detection: OcrDetection | null = null;
        if (autoLanguage || autoRotate) {
          const prepared = await prepareDetectionImage(source);
          detection = await detectPage(prepared.buffer);
        }

        const language = resolvePageLanguage(requestedLanguage, extraLang, detection);
        const initialRotation = autoRotate ? detection?.orientationDegrees ?? 0 : 0;

        const recognizeAt = async (rotation: number): Promise<{
          rotation: number;
          quality: ImageQuality;
          recognition: AdaptiveRecognition;
          oriented: Buffer;
        }> => {
          const oriented = rotation ? await rotateImageBuffer(source, rotation) : source;
          const quality = await analyzeImageQuality(oriented);
          const recognition = await recognizeAdaptive(oriented, language, {
            preprocess: enhance ? { binarize: false, deskew, upscale } : null,
            width: quality.width,
            height: quality.height,
          });
          return { rotation, quality, recognition, oriented };
        };

        let best = await recognizeAt(initialRotation);
        if (autoRotate && best.recognition.confidence < ROTATION_RETRY_CONFIDENCE) {
          for (const candidate of ROTATIONS) {
            if (candidate === best.rotation) continue;
            const attempt = await recognizeAt(candidate);
            if (scoreRecognition(attempt.recognition) > scoreRecognition(best.recognition)) {
              best = attempt;
            }
          }
        }

        const { recognition, quality, rotation } = best;
        const stats = recognition.preprocessing ?? NO_STATS;
        const notes = [...recognition.notes];
        if (embedImages) images.keep(pageImages, index + 1, [{ data: best.oriented }]);
        let engine: PageEngine = "tesseract";
        let text = recognition.text;
        let paragraphs = recognition.paragraphs;
        let words = recognition.words;
        let pageTables: string[][][] | undefined;

        if (aiAvailable && (aiMode === "force" || shouldEscalate(recognition))) {
          const vision = await recognizeWithVision(best.oriented, language);
          if (vision.ok) {
            engine = "ai";
            text = vision.text;
            paragraphs = aiParagraphs(vision.text);
            words = [];
            pageTables = vision.tables.length > 0 ? vision.tables : undefined;
            notes.push(`AI vision OCR via ${vision.provider ?? "AI"} (${vision.model ?? "vision model"})`);
            aiPages += 1;
          } else {
            aiFailures.push(index + 1);
            notes.push(`AI vision OCR failed: ${vision.error ?? "unknown error"}`);
          }
        }

        const marks = await detectPageMarks(best.oriented, {
          words: recognition.words,
          pageWidth: recognition.width || quality.width,
          pageHeight: recognition.height || quality.height,
        });
        const page: DocumentPage = {
          number: index + 1,
          text,
          confidence: recognition.confidence,
          paragraphs,
          source: "ocr",
          engine,
          words,
          tables: pageTables,
          marks,
          width: recognition.width || quality.width,
          height: recognition.height || quality.height,
          language,
          rotation,
        };
        documentPages.push(page);
        preprocessing.push({
          file: file.name,
          language,
          rotation,
          enhanced: recognition.enhanced,
          grayscale: stats.grayscale,
          deskewed: stats.deskewed,
          skewAngle: stats.skewAngle,
          contrastGain: stats.contrastGain,
          width: page.width,
          height: page.height,
          quality: pageQuality(quality),
          notes,
        });
      }

      const exportPageList = exportPages(documentPages);
      const title = files[0].name.replace(/\.[^.]+$/, "");
      const languageSummary = summarizeLanguage(
        documentPages.map((page) => page.language ?? ""),
      );
      const tablesCount = exportTableCount(exportPageList);
      const markSummary = summarizeMarks(documentPages.flatMap((page) => page.marks ?? []));
      const docx = await buildOcrDocx(documentPages, { title, images: embedImages ? pageImages : undefined });
      const html = buildOcrHtml(exportPageList, { title, language: languageSummary });
      const markdown = buildOcrMarkdown(exportPageList, { title });
      const json = buildOcrJson(exportPageList, { title, language: languageSummary });
      const xlsx = await buildOcrXlsx(exportPageList, { title, language: languageSummary });
      const csv = buildOcrCsv(exportPageList);
      const text = documentPages
        .map((page) => `--- Page ${page.number} ---\n${page.text.trim()}`)
        .join("\n\n");
      const averageConfidence =
        documentPages.length > 0
          ? documentPages.reduce((acc, page) => acc + page.confidence, 0) / documentPages.length
          : 0;

      if (averageConfidence < 70 && aiPages === 0) {
        warnings.push(
          "The average OCR confidence is below 70%. Low-quality scans, handwriting and unusual fonts reduce accuracy — review the extracted text before relying on it.",
        );
      }
      if (aiFailures.length > 0) {
        warnings.push(
          `AI vision OCR could not process page(s) ${aiFailures.join(", ")}; the built-in OCR result was kept for those pages.`,
        );
      }
      if (images.omitted.length > 0) {
        warnings.push(
          `Page image(s) ${images.omitted.join(", ")} were left out of the Word file because the embedded-image budget was reached. The text, searchable output and other exports are complete.`,
        );
      }

      return jsonResponse({
        ok: true,
        op: body.op,
        result: {
          pages: documentPages.map((page) => ({
            number: page.number,
            text: page.text,
            confidence: page.confidence,
            source: page.source,
            engine: page.engine,
            language: page.language,
            rotation: page.rotation,
            marks: page.marks,
          })),
          averageConfidence: Number(averageConfidence.toFixed(1)),
          characters: text.length,
          tables: tablesCount,
          marks: markSummary,
          aiPages,
          preprocessing,
          language: languageSummary,
          editableDocx: true,
          exports: ["docx", "html", "markdown", "json", "txt", "xlsx", "csv"],
        },
        files: [
          { name: "docnyx-ocr.docx", mime: DOCX_MIME, data: base64(docx) },
          { name: "docnyx-ocr.html", mime: "text/html", data: encodeText(html) },
          { name: "docnyx-ocr.md", mime: "text/markdown", data: encodeText(markdown) },
          { name: "docnyx-ocr.json", mime: "application/json", data: encodeText(json) },
          { name: "docnyx-ocr.txt", mime: "text/plain", data: encodeText(text) },
          { name: "docnyx-ocr.xlsx", mime: XLSX_MIME, data: base64(xlsx) },
          { name: "docnyx-ocr.csv", mime: "text/csv", data: encodeText(csv) },
        ],
        warnings,
        timingMs: Date.now() - started,
      });
    } else if (body.op === "ocrPdf") {
      const limits = processingLimits();
      const dpi = resolveDpi(body.options?.quality);
      const pdfData = files[0].data;
      const existing = await extractPdf(pdfData).catch(() => null);

      let totalPages = existing?.pageCount ?? 0;
      if (!existing) {
        const doc = await openPdf(pdfData).catch(() => null);
        if (doc) {
          totalPages = doc.numPages;
          await doc.cleanup().catch(() => {});
        }
      }

      const nativePages = new Map<number, string[]>();
      for (const page of existing?.pages ?? []) {
        const assessment = assessNativeText(page.text);
        if (assessment.useful) nativePages.set(page.number, assessment.lines);
      }

      const scanNumbers = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
        (number) => !nativePages.has(number),
      );
      assertPageBudget(scanNumbers.length, limits.ocrMaxPages, "OCR scan");

      const detectionMap = new Map<number, OcrDetection>();
      if ((autoLanguage || autoRotate) && scanNumbers.length > 0) {
        for await (const page of renderPdfPageStream(pdfData, {
          dpi: 110,
          format: "png",
          pages: scanNumbers,
        })) {
          detectionMap.set(page.number, await detectPage(page.buffer));
        }
      }

      const languageMap = new Map<number, string>();
      const rotationOffsets: Record<number, number> = {};
      for (const number of scanNumbers) {
        const detection = detectionMap.get(number) ?? null;
        languageMap.set(number, resolvePageLanguage(requestedLanguage, extraLang, detection));
        const offset = autoRotate ? detection?.orientationDegrees ?? 0 : 0;
        if (offset) rotationOffsets[number] = offset;
      }

      const searchablePages: SearchablePageInput[] = [];
      const ocrPages = new Map<number, DocumentPage>();
      const pageImages = new Map<number, { data: Buffer }[]>();
      const images = makeImageKeeper(limits.embedImageMaxBytes);

      for await (const page of renderPdfPageStream(pdfData, {
        dpi,
        format: "png",
        pages: scanNumbers,
        rotationOffsets,
      })) {
        const language = languageMap.get(page.number) ?? "eng";

        const recognizePage = async (
          renderedPage: RenderedPage,
          rotation: number,
        ): Promise<{ rendered: RenderedPage; rotation: number; recognition: AdaptiveRecognition }> => {
          const recognition = await recognizeAdaptive(renderedPage.buffer, language, {
            preprocess: enhance ? { binarize: false, deskew } : null,
            width: renderedPage.width,
            height: renderedPage.height,
          });
          return { rendered: renderedPage, rotation, recognition };
        };

        let best = await recognizePage(page, rotationOffsets[page.number] ?? 0);
        if (autoRotate && best.recognition.confidence < ROTATION_RETRY_CONFIDENCE) {
          for (const candidate of ROTATIONS) {
            if (candidate === best.rotation) continue;
            const [candidatePage] = await renderPdfPages(pdfData, {
              dpi,
              format: "png",
              pages: [page.number],
              rotationOffsets: candidate ? { [page.number]: candidate } : {},
            });
            const attempt = await recognizePage(candidatePage, candidate);
            if (scoreRecognition(attempt.recognition) > scoreRecognition(best.recognition)) {
              best = attempt;
            }
          }
        }

        const { recognition, rotation } = best;
        const stats = recognition.preprocessing ?? NO_STATS;
        const width = recognition.width || best.rendered.width;
        const height = recognition.height || best.rendered.height;
        const notes = [...recognition.notes];
        if (embedImages) images.keep(pageImages, page.number, [{ data: best.rendered.buffer }]);
        let engine: PageEngine = "tesseract";
        let text = recognition.text;
        let paragraphs = recognition.paragraphs;
        let words = recognition.words;
        let pageTables: string[][][] | undefined;

        if (aiAvailable && (aiMode === "force" || shouldEscalate(recognition))) {
          const vision = await recognizeWithVision(best.rendered.buffer, language);
          if (vision.ok) {
            engine = "ai";
            text = vision.text;
            paragraphs = aiParagraphs(vision.text);
            words = [];
            pageTables = vision.tables.length > 0 ? vision.tables : undefined;
            notes.push(
              `AI vision OCR via ${vision.provider ?? "AI"} (${vision.model ?? "vision model"}); the searchable PDF layer still uses the local OCR boxes`,
            );
            aiPages += 1;
          } else {
            aiFailures.push(page.number);
            notes.push(`AI vision OCR failed: ${vision.error ?? "unknown error"}`);
          }
        }

        const marks = await detectPageMarks(best.rendered.buffer, {
          words: recognition.words,
          pageWidth: width,
          pageHeight: height,
        });
        ocrPages.set(page.number, {
          number: page.number,
          text,
          confidence: recognition.confidence,
          paragraphs,
          source: "ocr",
          engine,
          words,
          tables: pageTables,
          marks,
          width,
          height,
          language,
          rotation,
        });
        searchablePages.push({
          number: page.number,
          words: recognition.words,
          text: recognition.text,
          hasText: false,
          viewportTransform: best.rendered.viewportTransform,
          scale: dpi / 72,
          deskew:
            recognition.enhanced && recognition.preprocessing?.deskewed
              ? {
                  angle: stats.skewAngle,
                  width,
                  height,
                }
              : undefined,
        });
        preprocessing.push({
          page: page.number,
          language,
          rotation,
          enhanced: recognition.enhanced,
          grayscale: stats.grayscale,
          deskewed: stats.deskewed,
          skewAngle: stats.skewAngle,
          contrastGain: stats.contrastGain,
          width,
          height,
          notes,
        });
      }

      const nativeNumbers = Array.from(nativePages.keys());
      const nativeImages: Map<number, PdfImage[]> =
        embedImages && nativeNumbers.length > 0
          ? await extractPdfImages(pdfData, nativeNumbers).catch(() => new Map<number, PdfImage[]>())
          : new Map<number, PdfImage[]>();

      const documentPages: DocumentPage[] = [];
      for (let number = 1; number <= totalPages; number++) {
        const ocrPageResult = ocrPages.get(number);
        if (ocrPageResult) {
          documentPages.push(ocrPageResult);
          continue;
        }
        const extracted = existing?.pages.find((page) => page.number === number);
        if (extracted) {
          const lines = nativePages.get(number) ?? [];
          const nativeWords: OcrWord[] = [];
          for (const line of extracted.lines) {
            if (!/[\p{L}\p{N}]/u.test(line.text)) continue;
            for (const item of line.items) {
              if (!item.text.trim()) continue;
              nativeWords.push({
                text: item.text,
                confidence: 100,
                bbox: {
                  x0: item.x,
                  y0: extracted.height - (item.y + item.height),
                  x1: item.x + item.width,
                  y1: extracted.height - item.y,
                },
              });
            }
          }
          if (embedImages) {
            const pictures = (nativeImages.get(number) ?? [])
              .filter((image) => image.areaRatio <= 0.75 && image.displayWidth >= 24)
              .slice(0, 8)
              .map((image) => ({ data: image.data }));
            if (pictures.length > 0) images.keep(pageImages, number, pictures);
          }
          documentPages.push({
            number,
            text: lines.join("\n"),
            confidence: 100,
            paragraphs: lines.map((line) => ({
              text: line,
              confidence: 100,
              lines: [],
            })),
            source: "native",
            engine: "native",
            words: nativeWords,
            width: extracted.width,
            height: extracted.height,
          });
        }
      }

      const searchable = await buildSearchablePdf(pdfData, searchablePages, {
        scale: dpi / 72,
        title: files[0].name,
      });
      const title = files[0].name.replace(/\.[^.]+$/, "");
      const exportPageList = exportPages(documentPages);
      const ocrDocumentPages = documentPages.filter((page) => page.source === "ocr");
      const languageSummary = summarizeLanguage(
        ocrDocumentPages.map((page) => page.language ?? ""),
      );
      const tablesCount = exportTableCount(exportPageList);
      const markSummary = summarizeMarks(documentPages.flatMap((page) => page.marks ?? []));
      const docx = await buildOcrDocx(documentPages, { title, images: embedImages ? pageImages : undefined });
      const html = buildOcrHtml(exportPageList, { title, language: languageSummary });
      const markdown = buildOcrMarkdown(exportPageList, { title });
      const json = buildOcrJson(exportPageList, { title, language: languageSummary });
      const xlsx = await buildOcrXlsx(exportPageList, { title, language: languageSummary });
      const csv = buildOcrCsv(exportPageList);
      const text = documentPages
        .map((page) => `--- Page ${page.number} ---\n${page.text.trim()}`)
        .join("\n\n");

      const averageConfidence =
        ocrDocumentPages.length > 0
          ? ocrDocumentPages.reduce((acc, page) => acc + page.confidence, 0) /
            ocrDocumentPages.length
          : 100;

      if (ocrDocumentPages.length > 0 && averageConfidence < 70 && aiPages === 0) {
        warnings.push(
          "The average OCR confidence is below 70%. Low-quality scans, handwriting and unusual fonts reduce accuracy — review the extracted text before relying on it.",
        );
      }
      if (aiFailures.length > 0) {
        warnings.push(
          `AI vision OCR could not process page(s) ${aiFailures.join(", ")}; the built-in OCR result was kept for those pages.`,
        );
      }
      if (images.omitted.length > 0) {
        warnings.push(
          `Page image(s) ${images.omitted.join(", ")} were left out of the Word file because the embedded-image budget was reached. The searchable PDF, text and other exports are complete.`,
        );
      }

      return jsonResponse({
        ok: true,
        op: body.op,
        result: {
          pages: documentPages.map((page) => ({
            number: page.number,
            text: page.text,
            confidence: page.confidence,
            source: page.source,
            engine: page.engine,
            language: page.language,
            rotation: page.rotation,
            marks: page.marks,
          })),
          averageConfidence: Number(averageConfidence.toFixed(1)),
          characters: text.length,
          tables: tablesCount,
          marks: markSummary,
          aiPages,
          preprocessing,
          language: languageSummary,
          dpi,
          searchablePdf: true,
          editableDocx: true,
          exports: [
            "searchable-pdf",
            "docx",
            "html",
            "markdown",
            "json",
            "txt",
            "xlsx",
            "csv",
          ],
        },
        files: [
          { name: "docnyx-searchable.pdf", mime: "application/pdf", data: base64(searchable) },
          { name: "docnyx-ocr.docx", mime: DOCX_MIME, data: base64(docx) },
          { name: "docnyx-ocr.html", mime: "text/html", data: encodeText(html) },
          { name: "docnyx-ocr.md", mime: "text/markdown", data: encodeText(markdown) },
          { name: "docnyx-ocr.json", mime: "application/json", data: encodeText(json) },
          { name: "docnyx-ocr.txt", mime: "text/plain", data: encodeText(text) },
          { name: "docnyx-ocr.xlsx", mime: XLSX_MIME, data: base64(xlsx) },
          { name: "docnyx-ocr.csv", mime: "text/csv", data: encodeText(csv) },
        ],
        warnings,
        timingMs: Date.now() - started,
      });
    } else {
      return jsonResponse({ ok: false, error: `Unknown operation "${body.op}".` }, 400);
    }
    });
  } catch (error) {
    if (error instanceof BusyError) {
      return jsonResponse(
        { ok: false, error: error.message, retryAfterSeconds: error.retryAfterSeconds, timingMs: Date.now() - started },
        503,
        { "retry-after": String(error.retryAfterSeconds) },
      );
    }
    if (error instanceof PlanLimitError) {
      return jsonResponse(
        { ok: false, error: error.message, code: error.code, limit: error.decision.limit, used: error.decision.used, planId: error.decision.planId, timingMs: Date.now() - started },
        429,
      );
    }
    if (error instanceof LimitError) {
      return jsonResponse(
        { ok: false, error: error.message, code: error.code, timingMs: Date.now() - started },
        422,
      );
    }
    if (error instanceof UploadError) {
      return jsonResponse({ ok: false, error: error.message, timingMs: Date.now() - started }, error.status);
    }
    const client = clientInputError(error);
    if (client) {
      return jsonResponse({ ok: false, error: client.message, timingMs: Date.now() - started }, client.status);
    }
    const message = error instanceof Error ? error.message : "OCR failed.";
    return jsonResponse({ ok: false, error: message, timingMs: Date.now() - started }, 500);
  }
}
