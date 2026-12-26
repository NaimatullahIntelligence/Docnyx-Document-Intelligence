import { extractPdf } from "@/lib/pdf/extract";
import { analyzeWorkbook } from "@/lib/sheets/analyze";
import { analyzeOsDocument, type OsAnalysis } from "@/lib/os/classify";
import { decodeFiles, jsonResponse, type DecodedFile, UploadError, clientInputError } from "@/lib/server/files";
import { enforceRateLimit, processingRule } from "@/lib/server/rate-limit";
import {
  assertFileCount,
  BusyError,
  LimitError,
  processingLimits,
  withProcessingSlot,
} from "@/lib/server/limits";
import { enforcePlanLimit } from "@/lib/server/plan-limits";
import { PlanLimitError } from "@/lib/billing/enforcement";

export const runtime = "nodejs";
export const maxDuration = 120;

const WORKSPACE_MAX_FILES = 8;
const MAX_TEXT_CHARS = 200_000;

type OsRequest = {
  files?: { name: string; data: string }[];
};

type OsDocumentResult = {
  id: string;
  name: string;
  mime: string;
  size: number;
  needsOcr: boolean;
  pages: number;
  extracted: boolean;
  error?: string;
  /** Text preview for the UI; the full text never needs to leave the server. */
  preview: string;
  analysis: OsAnalysis;
};

type Extracted = { text: string; pages: number; needsOcr: boolean; extracted: boolean; error?: string };

async function extractDocument(file: DecodedFile, index: number): Promise<Extracted> {
  const lower = file.name.toLowerCase();
  const isPdf = file.mime === "application/pdf" || lower.endsWith(".pdf");
  const isDocx = file.mime.includes("wordprocessingml") || lower.endsWith(".docx");
  const isImage = /^image\//.test(file.mime) || /\.(jpe?g|png)$/i.test(lower);
  const isSheet = /\.(xlsx|xls|csv)$/i.test(lower) || file.mime.includes("spreadsheet") || file.mime === "text/csv";
  const isText =
    file.mime === "text/plain" || file.mime === "application/json" || /\.(txt|md|json|rtf)$/i.test(lower);

  if (isPdf) {
    const pdf = await extractPdf(file.data);
    const text = pdf.pages.map((page) => page.text).join("\n\n").slice(0, MAX_TEXT_CHARS);
    return { text, pages: pdf.pageCount, needsOcr: !pdf.hasText || text.trim().length < 20, extracted: pdf.hasText };
  }

  if (isDocx) {
    const mammoth = (await import("mammoth")).default;
    const { value } = await mammoth.extractRawText({ buffer: Buffer.from(file.data) });
    return { text: value.slice(0, MAX_TEXT_CHARS), pages: 0, needsOcr: false, extracted: Boolean(value.trim()) };
  }

  if (isImage) {
    return { text: "", pages: 1, needsOcr: true, extracted: false };
  }

  if (isSheet) {
    if (file.mime === "text/csv" || lower.endsWith(".csv")) {
      const text = Buffer.from(file.data).toString("utf8").slice(0, MAX_TEXT_CHARS);
      return { text, pages: 0, needsOcr: false, extracted: Boolean(text.trim()) };
    }
    try {
      const analysis = await analyzeWorkbook(file.name, file.data);
      const lines: string[] = [];
      for (const sheet of analysis.sheets) {
        lines.push(`Sheet: ${sheet.name} (${sheet.rowCount} rows, ${sheet.columnCount} columns)`);
        lines.push(`Columns: ${sheet.columns.map((column) => column.name).join(", ")}`);
      }
      return { text: lines.join("\n"), pages: analysis.sheets.length, needsOcr: false, extracted: true };
    } catch (error) {
      return {
        text: "",
        pages: 0,
        needsOcr: false,
        extracted: false,
        error: clientInputError(error)?.message ?? "The spreadsheet could not be read.",
      };
    }
  }

  if (isText) {
    const text = Buffer.from(file.data).toString("utf8").slice(0, MAX_TEXT_CHARS);
    return { text, pages: 0, needsOcr: false, extracted: Boolean(text.trim()) };
  }

  // Unknown binary: try UTF-8, otherwise ask for OCR/convert.
  const text = Buffer.from(file.data).toString("utf8");
  const printable = text.replace(/[^\x09\x0a\x0d\x20-\x7e\u0600-\u06ff]/g, "");
  const readable = printable.length > file.data.byteLength * 0.6;
  return {
    text: readable ? text.slice(0, MAX_TEXT_CHARS) : "",
    pages: 0,
    needsOcr: !readable,
    extracted: readable,
    error: readable ? undefined : `Unsupported file type (${index + 1}) for automatic text extraction.`,
  };
}

export async function POST(request: Request) {
  const started = Date.now();

  const limited = enforceRateLimit(request, processingRule("os"));
  if (limited) return limited;

  let body: OsRequest;
  try {
    body = (await request.json()) as OsRequest;
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  try {
    const files = decodeFiles(body.files);
    await enforcePlanLimit("osActions", files.length);
    assertFileCount(files.length, Math.min(WORKSPACE_MAX_FILES, processingLimits().ocrMaxFiles), "Document workspace");

    const documents = await withProcessingSlot(Math.min(files.length, 2), "os-analyze", async () => {
      const results: OsDocumentResult[] = [];
      for (let index = 0; index < files.length; index += 1) {
        const file = files[index];
        try {
          const extracted = await extractDocument(file, index);
          const analysis = analyzeOsDocument({
            name: file.name,
            mime: file.mime,
            text: extracted.text,
            pages: extracted.pages,
            needsOcr: extracted.needsOcr,
          });
          results.push({
            id: `${index}-${file.name}`,
            name: file.name,
            mime: file.mime,
            size: file.data.byteLength,
            needsOcr: extracted.needsOcr,
            pages: extracted.pages,
            extracted: extracted.extracted,
            error: extracted.error,
            preview: extracted.text.trim().slice(0, 600),
            analysis,
          });
        } catch (error) {
          if (error instanceof UploadError) {
      return jsonResponse({ ok: false, error: error.message, timingMs: Date.now() - started }, error.status);
    }
    const message = clientInputError(error)?.message ?? "The document could not be analysed.";
          const analysis = analyzeOsDocument({ name: file.name, mime: file.mime, text: "" });
          results.push({
            id: `${index}-${file.name}`,
            name: file.name,
            mime: file.mime,
            size: file.data.byteLength,
            needsOcr: false,
            pages: 0,
            extracted: false,
            error: message,
            preview: "",
            analysis,
          });
        }
      }
      return results;
    });

    return jsonResponse({
      ok: true,
      documents,
      limits: { maxFiles: WORKSPACE_MAX_FILES },
      timingMs: Date.now() - started,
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
      return jsonResponse({ ok: false, error: error.message, code: error.code, limit: error.decision.limit, used: error.decision.used, planId: error.decision.planId, timingMs: Date.now() - started }, 429);
    }
    if (error instanceof LimitError) {
      return jsonResponse({ ok: false, error: error.message, code: error.code, timingMs: Date.now() - started }, 422);
    }
    const message = error instanceof Error ? error.message : "Document analysis failed.";
    return jsonResponse({ ok: false, error: message, timingMs: Date.now() - started }, 500);
  }
}
