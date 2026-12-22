import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { AutomationsView } from "@/components/automations-view";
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
    <div className="mx-auto max-w-5xl px-4 py-10">
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span>/</span>
        <span>Automations</span>
      </nav>

      <div className="mt-6 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Automations</h1>
        <p className="mt-3 text-muted-foreground">
          A workflow chains document operations into one repeatable job. API keys authenticate calls to the public API,
          and webhooks receive signed notifications when a run finishes.
        </p>
      </div>

      <div className="mt-10">
        <AutomationsView />
      </div>
    </div>
  );
}
