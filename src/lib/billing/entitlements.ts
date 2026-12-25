/**
 * Entitlement resolution (Stage 3A).
 *
 * Pure and deterministic: no provider calls, no database access. Callers pass
 * whatever subscription state they loaded; this module decides the plan.
 *
 * Safety rule: when billing is unconfigured (BILLING_MODE unset/off) or the
 * user has no active subscription, entitlements resolve to Free. Billing can
 * never accidentally grant a paid plan, and unconfigured billing behaves
 * exactly as Docnyx does today. Enforcement wiring is Stage 3B.
 */

import { getPlan, type PlanDefinition, type PlanId, type PlanLimits } from "./plans";

export type BillingMode = "off" | "test" | "live";

export type SubscriptionStatus =
  | "active"
  | "trialing"
  | "past_due"
  | "cancelled"
  | "incomplete";

export interface SubscriptionState {
  planId: string | null | undefined;
  status: SubscriptionStatus | string | null | undefined;
  /** End of the current paid period; cancelled plans keep access until then. */
  currentPeriodEnd?: Date | null;
}

export interface Entitlements {
  planId: PlanId;
  plan: PlanDefinition;
  limits: PlanLimits;
  billingMode: BillingMode;
  /** True when a paid plan is actually in effect. */
  isPaid: boolean;
}

export function billingModeFromEnv(
  env: Record<string, string | undefined> = process.env,
): BillingMode {
  const raw = env.BILLING_MODE?.trim().toLowerCase();
  if (raw === "test") return "test";
  // Stage 3 guard: "live" is deliberately NOT reachable by env alone.
  // Live billing requires Jan's explicit Stage 4 decision plus a real
  // provider adapter; until then BILLING_MODE=live behaves as off.
  return "off";
}

function freeEntitlements(billingMode: BillingMode): Entitlements {
  const plan = getPlan("free");
  return { planId: "free", plan, limits: plan.limits, billingMode, isPaid: false };
}

export function resolveEntitlements(
  subscription: SubscriptionState | null | undefined,
  options: { billingMode?: BillingMode; now?: Date } = {},
): Entitlements {
  const billingMode = options.billingMode ?? billingModeFromEnv();
  if (billingMode === "off" || !subscription) {
    return freeEntitlements(billingMode);
  }

  const now = options.now ?? new Date();
  const status = subscription.status;
  const inPaidPeriod =
    !subscription.currentPeriodEnd || subscription.currentPeriodEnd > now;

  const entitled =
    status === "active" ||
    status === "trialing" ||
    (status === "past_due" && inPaidPeriod) ||
    (status === "cancelled" && inPaidPeriod);

  if (!entitled) {
    return freeEntitlements(billingMode);
  }

  const plan = getPlan(subscription.planId);
  return {
    planId: plan.id,
    plan,
    limits: plan.limits,
    billingMode,
    isPaid: plan.id !== "free",
  };
}
