import { jsonResponse } from "@/lib/server/files";
import { TestCheckoutAdapter, BillingGuardError } from "@/lib/billing/checkout";
import { isPlanId } from "@/lib/billing/plans";

export const runtime = "nodejs";

/**
 * Test-mode checkout session creation (Stage 3C).
 * Disabled while BILLING_MODE is off; refuses live keys in test mode.
 * No real charge is ever created here.
 */
export async function POST(request: Request) {
  let body: {
    userId?: string;
    planId?: string;
    successUrl?: string;
    cancelUrl?: string;
  };
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }
  if (!body.userId || !isPlanId(body.planId)) {
    return jsonResponse({ ok: false, error: "userId and a valid planId are required." }, 400);
  }
  try {
    const adapter = new TestCheckoutAdapter();
    const session = await adapter.createSession({
      userId: body.userId,
      planId: body.planId,
      successUrl: body.successUrl ?? "/settings/billing?checkout=success",
      cancelUrl: body.cancelUrl ?? "/settings/billing?checkout=cancelled",
    });
    return jsonResponse({ ok: true, session });
  } catch (error) {
    if (error instanceof BillingGuardError) {
      return jsonResponse(
        { ok: false, error: error.message, code: error.code },
        error.status,
      );
    }
    return jsonResponse({ ok: false, error: "Checkout failed." }, 500);
  }
}
