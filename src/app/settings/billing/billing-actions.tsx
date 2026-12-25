"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useT } from "@/components/i18n/text";
import type { PlanId } from "@/lib/billing/plans";

/**
 * Upgrade / downgrade / cancel actions wired to the test checkout adapter.
 * In test mode these create fake sessions only; no real charge is made.
 */
export function BillingActions({ currentPlanId }: { currentPlanId: PlanId }) {
  const t = useT();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="mt-4 space-y-2">
      <div className="flex flex-wrap gap-2">
        {currentPlanId !== "career" ? (
          <Button asChild>
            <Link href="/settings/billing/checkout?plan=career">
              {`${currentPlanId === "free" ? t("billing.upgrade") : t("billing.downgrade")} — Career`}
            </Link>
          </Button>
        ) : null}
        {currentPlanId !== "pro" ? (
          <Button asChild>
            <Link href="/settings/billing/checkout?plan=pro">{`${t("billing.upgrade")} — Pro`}</Link>
          </Button>
        ) : null}
        {currentPlanId !== "free" ? (
          <Button
            variant="outline"
            onClick={() => setMessage("Cancellation is handled at period end in test mode.")}
          >
            {t("billing.cancel")}
          </Button>
        ) : null}
      </div>
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
    </div>
  );
}
