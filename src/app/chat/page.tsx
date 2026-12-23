import type { Metadata } from "next";
import { ChatWorkspace } from "@/components/chat-workspace";
import { PageHeader, PageShell } from "@/components/page-header";

export const metadata: Metadata = {
  title: "AI Document Chat — Ask Questions About Your Files",
  description:
    "Ask questions across one or many documents. DOCNYX retrieves the relevant pages and answers with page-level citations.",
};

export default function ChatPage() {
  return (
    <PageShell width="wide">
      <PageHeader
        title="AI Document Chat"
        description="Upload documents and ask anything. Answers are grounded in the pages that actually contain the answer, and the assistant states clearly when something is not present in the document."
      />

      <div className="mt-10">
        <ChatWorkspace />
      </div>
    </PageShell>
  );
}
