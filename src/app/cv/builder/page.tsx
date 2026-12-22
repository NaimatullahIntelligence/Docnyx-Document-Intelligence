import type { Metadata } from "next";
import Link from "next/link";
import { CvBuilder } from "@/components/cv/cv-builder";
import { CV_TEMPLATES_BY_ID } from "@/lib/cv/templates";

export const metadata: Metadata = {
  title: "CV Builder — Create a Professional CV Online",
  description:
    "Build a professional CV in your browser. Choose a template, write your content, review it for clarity and evidence, then download as PDF or Word.",
  keywords: ["cv builder", "resume builder", "create cv online", "free cv maker"],
};

export default async function CvBuilderPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  const { template } = await searchParams;
  const templateId = template && CV_TEMPLATES_BY_ID.has(template) ? template : undefined;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span>/</span>
        <Link href="/cv" className="hover:text-foreground">CV &amp; career</Link>
        <span>/</span>
        <span>Builder</span>
      </nav>

      <div className="mt-6 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">CV builder</h1>
        <p className="mt-3 text-muted-foreground">
          Write your CV once, keep every version, and export it as PDF or Word. Nothing is sent to an AI provider unless
          you explicitly ask for it.
        </p>
      </div>

      <div className="mt-10">
        <CvBuilder initialTemplateId={templateId} />
      </div>
    </div>
  );
}
