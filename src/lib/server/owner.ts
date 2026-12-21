import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { authenticateApiKey } from "@/lib/server/api-keys";

export type Owner = { userId: string; via: "session" | "api-key" };

/**
 * Resolves who is making the request: either a signed-in browser session or a
 * bearer API key. Both resolve to the same account, so the public API and the
 * dashboard never diverge.
 */
export async function resolveOwner(request: Request): Promise<Owner | null> {
  const apiKey = await authenticateApiKey(request);
  if (apiKey) {
    return { userId: apiKey.userId, via: "api-key" };
  }

  const session = await auth.api.getSession({ headers: await headers() });
  if (session?.user) {
    return { userId: session.user.id, via: "session" };
  }

  return null;
}
