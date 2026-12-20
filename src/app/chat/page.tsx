import type { Metadata } from "next";
import { ChatWorkspace } from "@/components/chat-workspace";

export const metadata: Metadata = {
  title: "AI Document Chat — Ask Questions About Your Files",
  description:
    "Ask questions across one or many documents. DOCNYX retrieves the relevant pages and answers with page-level citations.",
};

export default function ChatPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">AI Document Chat</h1>
        <p className="mt-3 text-muted-foreground">
          Upload documents and ask anything. Answers are grounded in the pages that actually contain the answer, and the
          assistant states clearly when something is not present in the document.
        </p>
      </div>

      <div className="mt-10">
        <ChatWorkspace />
      </div>
    </div>
  );
}
