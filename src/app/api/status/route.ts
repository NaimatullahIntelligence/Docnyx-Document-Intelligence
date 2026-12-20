import { aiConfigured, resolveProvider } from "@/lib/ai/provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const provider = resolveProvider();
  return Response.json({
    ok: true,
    ai: {
      configured: aiConfigured(),
      provider: provider.label,
      model: provider.model,
    },
    limits: {
      maxFileBytes: 25 * 1024 * 1024,
      maxTotalBytes: 60 * 1024 * 1024,
    },
  });
}
