import { jsonResponse } from "@/lib/server/files";
import { getSessionUser } from "@/lib/server/session";
import { listDeliveries } from "@/lib/server/webhooks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The delivery log for webhook calls made on your behalf. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return jsonResponse({ ok: false, error: "Sign in to view webhook deliveries." }, 401);
  }

  try {
    const deliveries = await listDeliveries(user.id, 100);
    return jsonResponse({ ok: true, deliveries });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load the delivery log.";
    return jsonResponse({ ok: false, error: message }, 500);
  }
}
