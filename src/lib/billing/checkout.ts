/**
 * Checkout adapter (Stage 3C) — provider-agnostic, test-mode only.
 *
 * Hard guard: while BILLING_MODE=test, live provider keys are refused.
 * While billing is off, checkout is disabled entirely. No real charges can
 * happen through this module; live activation is Stage 4 and needs a real
 * provider implementation behind this same interface.
 */

import { billingModeFromEnv, type BillingMode } from "./entitlements";
import { getPlan, isPlanId, type PlanId } from "./plans";

export class BillingGuardError extends Error {
  readonly status = 403;
  readonly code: string;

  constructor(message: string, code = "billing_guard") {
    super(message);
    this.name = "BillingGuardError";
    this.code = code;
  }
}

/** Refuse live keys in test mode, and any checkout while billing is off. */
export function assertCheckoutAllowed(
  mode: BillingMode,
  providerKey: string | undefined,
): void {
  if (mode === "off") {
    throw new BillingGuardError(
      "Billing is not enabled.",
      "billing_disabled",
    );
  }
  if (mode === "test" && providerKey && /^(sk|rk)_live_/.test(providerKey)) {
    throw new BillingGuardError(
      "Live provider keys are refused while BILLING_MODE=test.",
      "live_key_refused_in_test_mode",
    );
  }
}

export interface CheckoutSessionInput {
  userId: string;
  planId: PlanId;
  successUrl: string;
  cancelUrl: string;
}

export interface CheckoutSession {
  id: string;
  url: string;
  planId: PlanId;
  mode: BillingMode;
  /** Always true in 3C: no real charge is created. */
  testMode: true;
}

export interface CheckoutAdapter {
  createSession(input: CheckoutSessionInput): Promise<CheckoutSession>;
}

/**
 * Deterministic test adapter. Creates a fake session locally; never calls a
 * provider and never charges. A real provider adapter replaces this in
 * Stage 4 behind the same interface.
 */
export class TestCheckoutAdapter implements CheckoutAdapter {
  constructor(
    private readonly mode: BillingMode = billingModeFromEnv(),
    private readonly providerKey: string | undefined = process.env
      .BILLING_PROVIDER_KEY,
  ) {}

  async createSession(input: CheckoutSessionInput): Promise<CheckoutSession> {
    assertCheckoutAllowed(this.mode, this.providerKey);
    if (this.mode !== "test") {
      throw new BillingGuardError(
        "Only test-mode checkout exists in Stage 3C; live checkout is Stage 4.",
        "live_checkout_not_available",
      );
    }
    if (!isPlanId(input.planId) || input.planId === "free") {
      throw new BillingGuardError(
        "Checkout requires a paid plan.",
        "invalid_plan",
      );
    }
    const plan = getPlan(input.planId);
    const id = `cs_test_${input.userId}_${plan.id}`;
    return {
      id,
      url: `${input.successUrl}?session_id=${encodeURIComponent(id)}&test_mode=1`,
      planId: plan.id,
      mode: this.mode,
      testMode: true,
    };
  }
}
