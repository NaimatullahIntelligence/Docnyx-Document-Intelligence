"use client";

import { useState } from "react";
import Link from "next/link";
import { useT } from "@/components/i18n/text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PlanId } from "@/lib/billing/plans";

type CheckoutState = "review" | "processing" | "success" | "failure";

/**
 * Test-mode checkout step (Stage 6G). Reviews the chosen plan and confirms
 * through the existing test checkout adapter. TEST MODE badge and notice
 * always shown; no real charge, no provider promise. Placeholder prices
 * stay labelled as test prices.
 */
export function CheckoutView({
  planId,
  planName,
  priceLabel,
}: {
  planId: PlanId;
  planName: string;
  priceLabel: string;
}) {
  const t = useT();
  const [state, setState] = useState<CheckoutState>("review");

  async function confirm() {
    setState("processing");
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
      const data = await response.json().catch(() => null);
      setState(data?.ok ? "success" : "failure");
    } catch {
      setState("failure");
    }
  }

  if (state === "success") {
    return (
      <div role="status" className="space-y-4">
        <Badge variant="warning">TEST MODE</Badge>
        <h1 className="text-2xl font-semibold">{t("checkout.successHeading")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("checkout.successBody").replace("{plan}", planName)}
        </p>
        <Button asChild>
          <Link href="/library">{t("checkout.successButton")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="warning">TEST MODE</Badge>
        <h1 className="mt-2 text-2xl font-semibold">{t("checkout.heading")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("checkout.intro")}</p>
      </div>

      <section className="rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">{t("checkout.summaryHeading")}</h2>
        <dl className="mt-3 space-y-1 text-sm text-muted-foreground">
          <div>{t("checkout.summaryPlan").replace("{plan}", planName)}</div>
          <div>
            {t("checkout.summaryPrice")
              .replace("{price}", priceLabel)
              .replace("{billing_period}", t("checkout.summaryBillingPeriodMonthly"))}
          </div>
          <div className="font-medium text-foreground">
            {t("checkout.summaryTotalToday").replace("{price}", priceLabel)}
          </div>
        </dl>
        <p className="mt-4 text-sm text-muted-foreground">{t("checkout.testModeNotice")}</p>
      </section>

      {state === "failure" ? (
        <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-5">
          <p className="font-medium">{t("checkout.failureHeading")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("checkout.failureBody")}</p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={() => void confirm()} disabled={state === "processing"}>
          {state === "processing" ? t("checkout.processing") : t("checkout.confirmButton")}
        </Button>
        <Button asChild variant="ghost">
          <Link href="/pricing">{t("checkout.backToPlansLink")}</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href="/settings/billing">{t("checkout.cancelLink")}</Link>
        </Button>
      </div>
    </div>
  );
}
