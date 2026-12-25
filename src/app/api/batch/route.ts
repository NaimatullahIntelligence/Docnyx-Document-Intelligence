import JSZip from "jszip";
import { operationWeight, runOperation, type OutputFile } from "@/lib/server/operations";
import { base64, decodeFiles, jsonResponse, type DecodedFile, UploadError } from "@/lib/server/files";
import { enforceRateLimit, processingRule } from "@/lib/server/rate-limit";
import { BusyError, withProcessingSlot } from "@/lib/server/limits";
import { PdfError } from "@/lib/pdf/ops";

export const runtime = "nodejs";
export const maxDuration = 300;

type BatchRequest = {
  op: string;
  files?: { name: string; data: string }[];
  options?: Record<string, unknown>;
  merge?: boolean;
};

type BatchItem = {
  name: string;
  status: "completed" | "failed";
  outputs: { name: string; mime: string; size: number }[];
  warnings: string[];
  meta: Record<string, unknown>;
  error?: string;
  timingMs: number;
};

function toBuffer(data: string): Buffer {
  return Buffer.from(data, "base64");
}

export async function POST(request: Request) {
  const started = Date.now();

  const limited = enforceRateLimit(request, processingRule("batch"));
  if (limited) return limited;

  let body: BatchRequest;
  try {
    body = (await request.json()) as BatchRequest;
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  try {
    const files = decodeFiles(body.files);
    const items: BatchItem[] = [];
    const zip = new JSZip();
    let busy = 0;

    for (const file of files) {
      const itemStarted = Date.now();
      try {
        const { outputs, warnings, meta, cached } = await withProcessingSlot(
          operationWeight(body.op),
          body.op,
          () => runOperation(body.op, [file] as DecodedFile[], body.options ?? {}),
        );

        for (const output of outputs) {
          const buffer = toBuffer(output.data);
          zip.file(`${file.name.replace(/\.[^.]+$/, "")}/${output.name}`, buffer);
        }

        items.push({
          name: file.name,
          status: "completed",
          outputs: outputs.map((output: OutputFile) => ({
            name: output.name,
            mime: output.mime,
            size: toBuffer(output.data).byteLength,
          })),
          warnings,
          meta: cached ? { ...meta, cached: true } : meta,
          timingMs: Date.now() - itemStarted,
        });
      } catch (error) {
        if (error instanceof BusyError) busy += 1;
        items.push({
          name: file.name,
          status: "failed",
          outputs: [],
          warnings: [],
          meta: {},
          error: error instanceof Error ? error.message : "Processing failed.",
          timingMs: Date.now() - itemStarted,
        });
      }
    }

    const completed = items.filter((item) => item.status === "completed").length;
    const failed = items.length - completed;

    const zipBuffer = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });

    const warnings: string[] = [];
    if (failed > 0) {
      warnings.push(`${failed} of ${items.length} file(s) failed. Successful files are still included in the archive.`);
    }
    if (busy > 0) {
      warnings.push(
        `${busy} file(s) were skipped because the server was busy. Wait a few seconds and retry just those files.`,
      );
    }

    return jsonResponse({
      ok: completed > 0,
      op: body.op,
      result: { items, completed, failed },
      files: [
        {
          name: "docnyx-batch.zip",
          mime: "application/zip",
          data: base64(new Uint8Array(zipBuffer)),
        },
      ],
      warnings,
      meta: {
        files: items.length,
        completed,
        failed,
        totalMs: Date.now() - started,
      },
      timingMs: Date.now() - started,
    });
  } catch (error) {
    if (error instanceof UploadError) {
      return jsonResponse({ ok: false, error: error.message, timingMs: Date.now() - started }, error.status);
    }
    const message = error instanceof Error ? error.message : "Batch processing failed.";
    const status = error instanceof PdfError ? 422 : 500;
    return jsonResponse({ ok: false, error: message, timingMs: Date.now() - started }, status);
  }
}
