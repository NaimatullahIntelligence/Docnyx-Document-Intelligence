import type { Metadata } from "next";
import { ChatWorkspace } from "@/components/chat-workspace";
import { PageHeader, PageShell } from "@/components/page-header";
import { PAGE_SEO, buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata(PAGE_SEO.chat);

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
