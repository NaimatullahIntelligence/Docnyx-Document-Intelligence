import { readFile } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

/**
 * Serves the QPDF Emscripten glue script for the browser-side
 * Protect/Unlock tools, alongside /api/qpdf (the WASM binary).
 * Only the engine is downloaded; user files and passwords stay local.
 */
export async function GET() {
  const jsPath = path.join(
    process.cwd(),
    "node_modules",
    "@neslinesli93",
    "qpdf-wasm",
    "dist",
    "qpdf.js",
  );
  try {
    const js = await readFile(jsPath);
    return new Response(new Uint8Array(js), {
      headers: {
        "content-type": "text/javascript; charset=utf-8",
        "cache-control": "public, max-age=604800, immutable",
      },
    });
  } catch {
    return Response.json(
      { ok: false, error: "The PDF protection engine is unavailable." },
      { status: 503 },
    );
  }
}
