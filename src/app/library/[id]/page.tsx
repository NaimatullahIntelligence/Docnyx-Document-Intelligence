import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { DocumentDetailView } from "@/components/document-detail-view";
import { PageShell } from "@/components/page-header";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Document details",
  description: "Details for one document in your DOCNYX workspace.",
};

export const dynamic = "force-dynamic";

export default async function DocumentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect(`/auth/sign-in?redirectTo=/library/${encodeURIComponent(id)}`);
  }

  return (
    <PageShell width="wide">
      <DocumentDetailView key={id} id={id} />
    </PageShell>
  );
}
