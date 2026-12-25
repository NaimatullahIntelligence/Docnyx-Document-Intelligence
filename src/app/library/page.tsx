import type { Metadata } from "next";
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

      <div className="mt-10">
        <LibraryView />
      </div>
    </PageShell>
  );
}
