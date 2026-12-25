import type { Metadata } from "next";
import { PageShell } from "@/components/page-header";
import { AppearanceView } from "@/components/appearance-view";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Appearance — DOCNYX",
  description: "Theme and language settings for DOCNYX.",
};

export default function AppearancePage() {
  return (
    <PageShell>
      <AppearanceView />
    </PageShell>
  );
}
