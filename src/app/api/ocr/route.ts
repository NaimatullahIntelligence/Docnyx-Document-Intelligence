import { renderPdfPages } from "@/lib/pdf/render";
import { ocrImage, ocrPage, type OcrLanguage } from "@/lib/ocr";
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
    const pages: { number: number; text: string; confidence: number }[] = [];

    if (body.op === "ocrImage") {
      for (const [index, file] of files.entries()) {
        const result = await ocrImage(Buffer.from(file.data), lang);
        pages.push({ number: index + 1, text: result.text, confidence: result.confidence });
      }
    } else if (body.op === "ocrPdf") {
      const rendered = await renderPdfPages(files[0].data, { scale: 2 });
      for (const page of rendered) {
        const result = await ocrPage(page.buffer, page.number, lang);
        pages.push(result);
      }
    } else {
      return jsonResponse({ ok: false, error: `Unknown operation "${body.op}".` }, 400);
    }

    const text = pages
      .map((page) => `--- Page ${page.number} ---\n${page.text.trim()}`)
      .join("\n\n");
    const averageConfidence =
      pages.length > 0 ? pages.reduce((acc, page) => acc + page.confidence, 0) / pages.length : 0;

    const warnings: string[] = [];
    if (averageConfidence < 70) {
      warnings.push(
        "The average OCR confidence is below 70%. Low-quality scans, handwriting and unusual fonts reduce accuracy — review the extracted text before relying on it.",
      );
    }

    return jsonResponse({
      ok: true,
      op: body.op,
      result: { pages, averageConfidence: Number(averageConfidence.toFixed(1)), characters: text.length },
      files: [{ name: "docnyx-ocr.txt", mime: "text/plain", data: base64(new TextEncoder().encode(text)) }],
      warnings,
      timingMs: Date.now() - started,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "OCR failed.";
    return jsonResponse({ ok: false, error: message, timingMs: Date.now() - started }, 500);
  }
}
