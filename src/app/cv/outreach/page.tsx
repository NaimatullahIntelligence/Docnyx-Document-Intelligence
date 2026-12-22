import type { Metadata } from "next";
import Link from "next/link";
import { CvOutreachClient } from "./cv-outreach-client";

export const metadata: Metadata = {
  title: "Application Email & Follow-up Generator — DOCNYX",
  description:
    "Generate an application email or a follow-up letter from your CV. Drafts reuse only facts you supplied and never invent an achievement or an interview.",
  keywords: ["application email", "follow-up letter", "job application email", "interview follow up"],
};

export default function CvOutreachPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span>/</span>
        <Link href="/cv" className="hover:text-foreground">CV &amp; career</Link>
        <span>/</span>
        <span>Outreach</span>
      </nav>

      <div className="mt-6 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Application email &amp; follow-up</h1>
        <p className="mt-3 text-muted-foreground">
          Short messages to send with your CV. The drafts reuse only what your CV states — no invented achievements,
          no assumed interview and no promised reply. Every draft is a starting point for you to edit.
        </p>
      </div>

      <div className="mt-10">
        <CvOutreachClient />
      </div>
    </div>
  );
}
