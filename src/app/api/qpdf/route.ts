import { readFile } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

/**
 * Serves the QPDF WebAssembly binary for the browser-side Protect/Unlock
 * tools. Only the engine is downloaded; the user's PDF and password are
 * processed locally in the browser and never reach this server.
 */
export async function GET() {
  const wasmPath = path.join(
    process.cwd(),
    "node_modules",
    "@neslinesli93",
    "qpdf-wasm",
    "dist",
    "qpdf.wasm",
  );
  try {
    const wasm = await readFile(wasmPath);
    return new Response(new Uint8Array(wasm), {
      headers: {
        "content-type": "application/wasm",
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
