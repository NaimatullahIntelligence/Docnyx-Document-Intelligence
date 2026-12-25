"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { PlanId } from "@/lib/billing/plans";

/**
 * Upgrade / downgrade / cancel actions wired to the test checkout adapter.
 * In test mode these create fake sessions only; no real charge is made.
 */
export function BillingActions({ currentPlanId }: { currentPlanId: PlanId }) {
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function changePlan(planId: PlanId) {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          userId: "anonymous",
          planId,
          successUrl: "/settings/billing?checkout=success",
          cancelUrl: "/settings/billing?checkout=cancelled",
        }),
      });
      const data = await response.json();
      setMessage(
        data.ok
          ? `Test checkout session created: ${data.session.id} (no charge).`
          : (data.error ?? "Checkout failed."),
      );
    } catch {
      setMessage("Checkout failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 space-y-2">
      <div className="flex flex-wrap gap-2">
        {currentPlanId !== "career" ? (
          <Button asChild disabled={busy}>
            <Link href="/settings/billing/checkout?plan=career">
              {currentPlanId === "free" ? "Upgrade to Career" : "Downgrade to Career"}
            </Link>
          </Button>
        ) : null}
        {currentPlanId !== "pro" ? (
          <Button asChild disabled={busy}>
            <Link href="/settings/billing/checkout?plan=pro">Upgrade to Pro</Link>
          </Button>
        ) : null}
        {currentPlanId !== "free" ? (
          <Button
            disabled={busy}
            variant="outline"
            onClick={() => setMessage("Cancellation is handled at period end in test mode.")}
          >
            Cancel plan
          </Button>
        ) : null}
      </div>
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
    </div>
  );
}
