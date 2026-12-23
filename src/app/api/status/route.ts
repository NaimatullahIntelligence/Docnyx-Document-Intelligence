import { aiConfigured, resolveProvider } from "@/lib/ai/provider";
import { MAX_FILE_BYTES, MAX_TOTAL_BYTES } from "@/lib/server/files";
import { processingLimits, processingSnapshot } from "@/lib/server/limits";
import { resultCacheStats } from "@/lib/server/result-cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const provider = resolveProvider();
  return Response.json(
    {
      ok: true,
      ai: {
        configured: aiConfigured(),
        provider: provider.label,
        model: provider.model,
      },
      limits: {
        maxFileBytes: MAX_FILE_BYTES,
        maxTotalBytes: MAX_TOTAL_BYTES,
        ...processingLimits(),
      },
      processing: processingSnapshot(),
      cache: resultCacheStats(),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
