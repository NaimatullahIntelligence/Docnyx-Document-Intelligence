import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { LibraryView } from "@/components/library-view";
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
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">My Documents</h1>
        <p className="mt-3 text-muted-foreground">
          Every job you run is recorded against your account: the file name, the tool and the result summary. The
          documents themselves are processed in memory and never stored.
        </p>
      </div>

      <div className="mt-10">
        <LibraryView />
      </div>
    </div>
  );
}
