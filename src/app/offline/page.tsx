import type { Metadata } from "next";
import Link from "next/link";
import { CloudOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/page-header";

export const metadata: Metadata = {
  title: "You are offline",
  description: "DOCNYX cannot reach the network right now.",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <PageShell width="narrow">
      <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
        <span className="grid size-14 place-items-center rounded-2xl border border-border bg-muted/40 text-muted-foreground" aria-hidden="true">
          <CloudOff className="size-7" />
        </span>
        <h1 className="mt-6 text-2xl font-semibold tracking-tight">You&rsquo;re offline</h1>
        <p className="measure mt-2 text-sm text-muted-foreground">
          DOCNYX needs a connection to process documents. Your saved work is safe — reconnect and try again.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Button asChild>
            <Link href="/tools">Browse tools</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Go home</Link>
          </Button>
        </div>
      </div>
    </PageShell>
  );
}
