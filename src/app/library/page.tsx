import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { LibraryView } from "@/components/library-view";
import { PageHeader, PageShell } from "@/components/page-header";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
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
        title="My Documents"
        description="Every job you run is recorded against your account: the file name, the tool and the result summary. The documents themselves are processed in memory and never stored."
      />

      <div className="mt-10">
        <LibraryView />
      </div>
    </PageShell>
  );
}
