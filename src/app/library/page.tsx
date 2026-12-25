import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { LibraryView } from "@/components/library-view";
import { PageHeader, PageShell } from "@/components/page-header";
import { auth } from "@/lib/auth";
import { T } from "@/components/i18n/text";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "My Documents",
  description: "Your processing history: every document you converted, OCR'd or analysed with DOCNYX.",
};

export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/auth/sign-in?redirectTo=/library");
  }

  return (
    <PageShell width="wide">
      <PageHeader
        title={<T k="workspace.heading" />}
        description={<T k="workspace.intro" />}
      />

      <section className="mt-10">
        <h2 className="text-lg font-semibold"><T k="dashboard.quickActionsHeading" /></h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Link href="/tools/pdf-to-word" className="rounded-xl border border-border bg-card p-5 shadow-xs transition hover:border-primary/30">
            <p className="font-medium"><T k="dashboard.actionConvertPdf" /></p>
            <p className="mt-1 text-sm text-muted-foreground"><T k="dashboard.actionConvertPdfBody" /></p>
          </Link>
          <Link href="/cv/builder" className="rounded-xl border border-border bg-card p-5 shadow-xs transition hover:border-primary/30">
            <p className="font-medium"><T k="cv.start" /></p>
            <p className="mt-1 text-sm text-muted-foreground"><T k="dashboard.actionBuildCvBody" /></p>
          </Link>
          <Link href="/guides" className="rounded-xl border border-border bg-card p-5 shadow-xs transition hover:border-primary/30">
            <p className="font-medium"><T k="nav.guides" /></p>
            <p className="mt-1 text-sm text-muted-foreground"><T k="dashboard.actionBrowseGuidesBody" /></p>
          </Link>
        </div>
      </section>

      <p className="mt-10 text-sm text-muted-foreground"><T k="bulk.selectHint" /></p>
      <div className="mt-4">
        <LibraryView />
      </div>
    </PageShell>
  );
}
