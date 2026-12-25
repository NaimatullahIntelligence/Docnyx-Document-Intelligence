import path from "node:path";
import { MAX_UPLOAD_FILE_MB, MAX_UPLOAD_TOTAL_MB } from "../product-facts";

export type IncomingFile = {
  name: string;
  data: string;
};

export type DecodedFile = {
  name: string;
  data: Uint8Array;
  mime: string;
};

export const MAX_FILE_BYTES = MAX_UPLOAD_FILE_MB * 1024 * 1024;
export const MAX_TOTAL_BYTES = MAX_UPLOAD_TOTAL_MB * 1024 * 1024;
export const MAX_FILES = 20;

export function sanitizeName(name: string): string {
  const base = path.basename(name || "file").replace(/[^\p{L}\p{N}._\- ]+/gu, "_").trim();
  return (base || "file").slice(0, 120);
}

export function detectMime(data: Uint8Array, name: string): string {
  if (data[0] === 0x25 && data[1] === 0x50 && data[2] === 0x44 && data[3] === 0x46) return "application/pdf";
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return "image/jpeg";
  if (data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47) return "image/png";
  if (data[0] === 0x50 && data[1] === 0x4b && data[2] === 0x03 && data[3] === 0x04) {
    if (name.endsWith(".docx")) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    if (name.endsWith(".xlsx")) return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    return "application/zip";
  }
  if (data[0] === 0x7b || data[0] === 0x5b) return "application/json";
  const head = Buffer.from(data.subarray(0, 2048)).toString("utf8");
  if (!head.includes("\u0000")) return "text/plain";
  return "application/octet-stream";
}

/**
 * A damaged/unsupported input file surfacing from a parser library is a
 * client error (422) with a clean message; raw library messages must not
 * leak as a 500. Returns null for genuine server errors.
 */
export function clientInputError(error: unknown): { status: number; message: string } | null {
  const message = error instanceof Error ? error.message : "";
  if (/invalid pdf|pdf structure|central directory|is this a zip|corrupt|damaged|unsupported (image|file|format)|could not be parsed|no pages/i.test(message)) {
    return { status: 422, message: "This file could not be read. It may be damaged or in an unsupported format." };
  }
  return null;
}

/** Client upload problem (empty/oversized/too many): carries its HTTP status. */
export class UploadError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "UploadError";
    this.status = status;
  }
}

export function decodeFiles(files: IncomingFile[] | undefined): DecodedFile[] {
  if (!files || files.length === 0) throw new UploadError("No file was received.", 400);
  if (files.length > MAX_FILES) {
    throw new UploadError(`Too many files: the limit is ${MAX_FILES} per request.`, 400);
  }
  const decoded: DecodedFile[] = [];
  let total = 0;

  for (const file of files) {
    // Reject oversized payloads before allocating the decoded buffer:
    // base64 expands data by ~4/3, so length bounds the decoded size.
    if (typeof file.data !== "string" || file.data.length > Math.ceil(MAX_FILE_BYTES * 1.4)) {
      throw new UploadError(`${file.name}: exceeds the ${Math.round(MAX_FILE_BYTES / 1024 / 1024)} MB per-file limit.`, 413);
    }
    const buffer = Buffer.from(file.data, "base64");
    if (buffer.byteLength === 0) throw new UploadError(`${file.name}: the file is empty.`, 400);
    if (buffer.byteLength > MAX_FILE_BYTES) {
      throw new UploadError(`${file.name}: exceeds the ${Math.round(MAX_FILE_BYTES / 1024 / 1024)} MB per-file limit.`, 413);
    }
    total += buffer.byteLength;
    if (total > MAX_TOTAL_BYTES) {
      throw new UploadError(`Total upload exceeds the ${MAX_UPLOAD_TOTAL_MB} MB limit.`, 413);
    }
    decoded.push({ name: sanitizeName(file.name), data: new Uint8Array(buffer), mime: detectMime(new Uint8Array(buffer), file.name) });
  }

  return decoded;
}

export function base64(data: Uint8Array): string {
  return Buffer.from(data).toString("base64");
}

export function jsonResponse(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...extraHeaders },
  });
}
