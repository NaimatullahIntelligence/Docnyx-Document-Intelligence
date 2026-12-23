import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/page-header";

export default function NotFound() {
  return (
    <PageShell width="narrow" className="flex min-h-[70vh] items-center justify-center">
      <div className="flex w-full flex-col items-center text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <Compass className="size-6" aria-hidden="true" />
        </span>
        <p className="mt-6 text-xs font-medium uppercase tracking-wide text-primary">404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">This page doesn't exist</h1>
        <p className="mt-3 max-w-md text-muted-foreground text-pretty">
          The page you were looking for has moved or was never here. Every tool is still one click away.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/">Back home</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/tools">Browse tools</Link>
          </Button>
        </div>
      </div>
    </PageShell>
  );
}
