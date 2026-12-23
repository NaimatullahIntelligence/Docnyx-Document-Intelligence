import type { Metadata } from "next";
import { PageShell } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How DOCNYX handles your documents: in-memory processing, no training on your files, and no cross-user access.",
};

export default function PrivacyPage() {
  return (
    <PageShell width="narrow">
      <article>
        <h1 className="text-3xl font-semibold tracking-tight text-balance">Privacy Policy</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated: {new Date().toLocaleDateString("en-GB")}</p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">
          <section>
          <h2 className="text-lg font-semibold text-foreground">What we process</h2>
          <p className="mt-2">
            When you run a tool, the file you selected is transferred to the DOCNYX server for the duration of that job.
            Files are held in memory while processing and are not written to permanent storage. When the job ends, the
            in-memory copy is released.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground">Model training</h2>
          <p className="mt-2">
            Your documents are never used to train models. If you connect an AI provider, the retrieved passages required
            to answer your question are sent to that provider under your own credentials and their data-retention terms
            apply to that request.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground">Isolation between users</h2>
          <p className="mt-2">
            DOCNYX has no shared document library. One user cannot access another user's files. If you create an account,
            the processing history you see is scoped to your account and is only readable by you. Anyone not signed in sees
            no history at all, and the history kept in your browser before you signed up can be cleared at any time from the
            My Documents page.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground">Accounts</h2>
          <p className="mt-2">
            If you sign up, we store your name, email address and a hashed password in our database. Sessions are stored as
            server-side session records with an expiry, and your password is never stored in plain text. You can delete
            your account and its history at any time.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground">What we store</h2>
          <p className="mt-2">
            No document content is stored. What is stored is the name of each file you processed, the tool you used, its
            size and the result summary, plus basic technical logs (job timing, success or failure, and anonymous error
            messages) that may be retained for reliability and debugging and never contain document content.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground">Your rights</h2>
          <p className="mt-2">
            Because we do not retain document content, there is normally nothing to export. You can delete individual
            records from My Documents, clear your local history instantly, and stop using the service at any time.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground">Compliance</h2>
          <p className="mt-2">
            DOCNYX does not yet hold formal compliance certifications. We do not claim any. Requirements such as GDPR or
            HIPAA applicability depend on how your organisation uses the service, and enterprise terms covering data
            processing agreements, retention and breach notification are part of the Business plan roadmap.
          </p>
        </section>
        </div>
      </article>
    </PageShell>
  );
}
