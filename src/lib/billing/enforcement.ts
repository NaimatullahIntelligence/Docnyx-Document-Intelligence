/**
 * Plan-limit enforcement core (Stage 3B).
 *
 * Pure decision logic: given entitlements, a metric, current usage and the
 * amount about to be consumed, decide allow/block with a clear error shape.
 *
 * Safety rule: when billing is off/unconfigured, everything is allowed —
 * behavior is exactly as before billing existed. Enforcement only bites in
 * test/live mode, and only past the plan's limit.
 */

import type { Entitlements } from "./entitlements";
import type { PlanLimits } from "./plans";

export type UsageMetric =
  | "conversions"
  | "ocrPages"
  | "osActions"
  | "cvVersions"
  | "storageMb";

const METRIC_LIMIT_KEY: Record<UsageMetric, keyof PlanLimits> = {
  conversions: "conversionsPerMonth",
  ocrPages: "ocrPagesPerMonth",
  osActions: "osActionsPerMonth",
  cvVersions: "cvVersions",
  storageMb: "storageMb",
};

const METRIC_LABEL: Record<UsageMetric, string> = {
  conversions: "conversions",
  ocrPages: "OCR pages",
  osActions: "Document OS actions",
  cvVersions: "saved CV versions",
  storageMb: "storage (MB)",
};

export interface LimitDecision {
  allowed: boolean;
  metric: UsageMetric;
  limit: number;
  used: number;
  requested: number;
  remaining: number;
  planId: string;
  /** Present only when blocked. */
  error?: {
    code: "plan_limit_exceeded";
    status: 429;
    message: string;
  };
}

export function checkPlanLimit(
  entitlements: Entitlements,
  metric: UsageMetric,
  used: number,
  requested = 1,
): LimitDecision {
  const limit = entitlements.limits[METRIC_LIMIT_KEY[metric]];
  const remaining = Math.max(0, limit - used);
  const base = {
    metric,
    limit,
    used,
    requested,
    remaining,
    planId: entitlements.planId,
  };

  if (entitlements.billingMode === "off") {
    return { ...base, allowed: true };
  }
  if (used + requested <= limit) {
    return { ...base, allowed: true };
  }
  return {
    ...base,
    allowed: false,
    error: {
      code: "plan_limit_exceeded",
      status: 429,
      message:
        `Your ${entitlements.plan.name} plan includes ${limit} ${METRIC_LABEL[metric]} ` +
        `per month and you have used ${used}. Upgrade your plan to continue.`,
    },
  };
}

export class PlanLimitError extends Error {
  readonly status = 429;
  readonly code = "plan_limit_exceeded" as const;
  readonly decision: LimitDecision;

  constructor(decision: LimitDecision) {
    super(decision.error?.message ?? "Plan limit exceeded.");
    this.name = "PlanLimitError";
    this.decision = decision;
  }
}

/** Monthly period key, e.g. "2026-12" (UTC). */
export function periodKeyFor(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}
