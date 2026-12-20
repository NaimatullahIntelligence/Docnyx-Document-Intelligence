import type { Metadata } from "next";
import { LibraryView } from "@/components/library-view";

export const metadata: Metadata = {
  title: "My Documents",
  description: "Your processing history: every document you converted, OCR'd or analysed with DOCNYX.",
};

export default function LibraryPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">My Documents</h1>
        <p className="mt-3 text-muted-foreground">
          A local record of everything you processed in this browser. No account, no server-side history, and no files
          retained after a job finishes.
        </p>
      </div>

      <div className="mt-10">
        <LibraryView />
      </div>
    </div>
  );
}
