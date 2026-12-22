import { renderPdfPages } from "@/lib/pdf/render";
import { extractPdf } from "@/lib/pdf/extract";
import { ocrImage, ocrPage, type OcrLanguage } from "@/lib/ocr";
import { preprocessImage } from "@/lib/ocr/preprocess";
import { buildSearchablePdf, type SearchablePageInput } from "@/lib/pdf/searchable";
import { base64, decodeFiles, jsonResponse, type IncomingFile } from "@/lib/server/files";

export const runtime = "nodejs";
export const maxDuration = 300;

type OcrRequest = {
  op: string;
  files?: IncomingFile[];
  options?: Record<string, unknown>;
};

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
    const lang = (String(body.options?.lang ?? "eng") as OcrLanguage) ?? "eng";
    const enhance = body.options?.enhance !== false;
    const deskew = body.options?.deskew !== false;

    const pages: { number: number; text: string; confidence: number }[] = [];
    const warnings: string[] = [];
    const preprocessing: Record<string, unknown>[] = [];

    if (body.op === "ocrImage") {
      for (const [index, file] of files.entries()) {
        const source = Buffer.from(file.data);
        const prepared = enhance
          ? await preprocessImage(source, { binarize: false, deskew })
          : null;
        const input = prepared ? prepared.buffer : source;
        const result = await ocrImage(input, lang);
        pages.push({ number: index + 1, text: result.text, confidence: result.confidence });
        if (prepared) {
          preprocessing.push({
            file: file.name,
            grayscale: prepared.stats.grayscale,
            deskewed: prepared.stats.deskewed,
            skewAngle: prepared.stats.skewAngle,
            contrastGain: prepared.stats.contrastGain,
          });
        }
      }
    } else if (body.op === "ocrPdf") {
      const existing = await extractPdf(files[0].data).catch(() => null);
      const nativeTextPages = new Set(
        (existing?.pages ?? [])
          .filter((page) => page.text.replace(/\s+/g, "").length > 5)
          .map((page) => page.number),
      );

      const rendered = await renderPdfPages(files[0].data, { scale: 2, format: "jpeg", quality: 0.92 });

      const searchablePages: SearchablePageInput[] = [];

      for (const page of rendered) {
        const prepared = enhance
          ? await preprocessImage(page.buffer, { binarize: false, deskew })
          : null;
        const input = prepared ? prepared.buffer : page.buffer;
        const result = await ocrPage(input, page.number, lang);
        pages.push(result);
        searchablePages.push({
          number: page.number,
          words: result.words,
          text: result.text,
          hasText: nativeTextPages.has(page.number),
          viewportTransform: page.viewportTransform,
          scale: 2,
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

      const searchable = await buildSearchablePdf(files[0].data, searchablePages, { scale: 2, title: files[0].name });
      const text = pages
        .map((page) => `--- Page ${page.number} ---\n${page.text.trim()}`)
        .join("\n\n");

      const averageConfidence =
        pages.length > 0 ? pages.reduce((acc, page) => acc + page.confidence, 0) / pages.length : 0;

      if (averageConfidence < 70) {
        warnings.push(
          "The average OCR confidence is below 70%. Low-quality scans, handwriting and unusual fonts reduce accuracy — review the extracted text before relying on it.",
        );
      }

      return jsonResponse({
        ok: true,
        op: body.op,
        result: {
          pages,
          averageConfidence: Number(averageConfidence.toFixed(1)),
          characters: text.length,
          preprocessing,
          searchablePdf: true,
        },
        files: [
          { name: "docnyx-searchable.pdf", mime: "application/pdf", data: base64(searchable) },
          { name: "docnyx-ocr.txt", mime: "text/plain", data: base64(new TextEncoder().encode(text)) },
        ],
        warnings,
        timingMs: Date.now() - started,
      });
    } else {
      return jsonResponse({ ok: false, error: `Unknown operation "${body.op}".` }, 400);
    }

    const text = pages
      .map((page) => `--- Page ${page.number} ---\n${page.text.trim()}`)
      .join("\n\n");
    const averageConfidence =
      pages.length > 0 ? pages.reduce((acc, page) => acc + page.confidence, 0) / pages.length : 0;

    if (averageConfidence < 70) {
      warnings.push(
        "The average OCR confidence is below 70%. Review the extracted text before relying on it.",
      );
    }

    return jsonResponse({
      ok: true,
      op: body.op,
      result: { pages, averageConfidence: Number(averageConfidence.toFixed(1)), characters: text.length, preprocessing },
      files: [{ name: "docnyx-ocr.txt", mime: "text/plain", data: base64(new TextEncoder().encode(text)) }],
      warnings,
      timingMs: Date.now() - started,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "OCR failed.";
    return jsonResponse({ ok: false, error: message, timingMs: Date.now() - started }, 500);
  }
}
