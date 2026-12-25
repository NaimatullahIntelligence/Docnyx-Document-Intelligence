import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { PageShell } from "@/components/page-header";
import { AccountView } from "@/components/account-view";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Your account — DOCNYX",
  description: "Manage your DOCNYX profile and preferences.",
};

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/auth/sign-in?redirectTo=/account");
  }

  return (
    <PageShell>
      <AccountView
        name={session.user.name}
        email={session.user.email}
        emailVerified={Boolean(session.user.emailVerified)}
      />
    </PageShell>
  );
}
