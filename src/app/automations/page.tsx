import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { AutomationsView } from "@/components/automations-view";
import { PageHeader, PageShell } from "@/components/page-header";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Automations & Developer API — DOCNYX",
  description:
    "Chain document operations into repeatable workflows, issue API keys and receive signed webhook notifications.",
};

export default async function AutomationsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    redirect("/auth/sign-in?redirectTo=/automations");
  }

  return (
    <PageShell width="default">
      <PageHeader
        crumbs={[
          { labelKey: "nav.home", href: "/" },
          { label: "Automations" },
        ]}
        title="Automations"
        description="A workflow chains document operations into one repeatable job. API keys authenticate calls to the public API, and webhooks receive signed notifications when a run finishes."
      />

      <div className="mt-10">
        <AutomationsView />
      </div>
    </PageShell>
  );
}
