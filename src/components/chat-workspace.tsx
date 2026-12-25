"use client";

import { useEffect, useState } from "react";
import { Bot, Loader2, MessageSquare, Send, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { UploadDropzone } from "@/components/upload-dropzone";
import { useLibrary } from "@/lib/store";
import { chatBridgeToFile, consumeChatBridge } from "@/lib/os/chat-bridge";

type Message = {
  role: "user" | "assistant";
  content: string;
  citations?: { marker: number; page: number }[];
  mode?: string;
};

type ChatResponse = {
  ok: boolean;
  error?: string;
  result?: { answer: string; citations: { marker: number; page: number }[]; mode: string; provider?: string };
  warnings?: string[];
};

export function ChatWorkspace() {
  const [files, setFiles] = useState<File[]>([]);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<string | null>(null);
  const addEntry = useLibrary((state) => state.addEntry);
  const [bridgedFrom, setBridgedFrom] = useState<string | null>(null);

  // Chat-OS bridge: a working file handed over from the Document OS arrives
  // already loaded, so the user never re-uploads it.
  useEffect(() => {
    const payload = consumeChatBridge();
    if (payload) {
      // One-shot sessionStorage handoff consumed on mount; consuming
      // during render would not be StrictMode/double-render safe.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFiles((current) => [...current, chatBridgeToFile(payload)]);
      setBridgedFrom(payload.docType ? `${payload.name} (${payload.docType})` : payload.name);
    }
  }, []);

  async function send() {
    if (!question.trim() || busy) return;
    if (files.length === 0) {
      setError("Add at least one document first.");
      return;
    }

    setError(null);
    setBusy(true);
    const userMessage: Message = { role: "user", content: question.trim() };
    setMessages((current) => [...current, userMessage]);

    try {
      const payload = await Promise.all(
        files.map(async (file) => ({
          name: file.name,
          data: await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
            reader.onerror = () => reject(new Error("Could not read the file."));
            reader.readAsDataURL(file);
          }),
        })),
      );

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: question.trim(),
          files: payload,
          history: messages.slice(-6).map((message) => ({ role: message.role, content: message.content })),
        }),
      });

      const data = (await response.json()) as ChatResponse;
      if (!data.ok || !data.result) {
        setError(data.error ?? "The assistant could not answer that question.");
      } else {
        setMessages((current) => [
          ...current,
          {
            role: "assistant",
            content: data.result!.answer,
            citations: data.result!.citations,
            mode: data.result!.mode,
          },
        ]);
        setMode(data.result!.mode);
        addEntry({
          name: files.map((file) => file.name).join(" + "),
          tool: "chat",
          toolLabel: "AI Document Chat",
          size: files.reduce((acc, file) => acc + file.size, 0),
          pages: null,
          status: "completed",
          note: question.trim().slice(0, 120),
        });
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
      <div className="space-y-4">
        <div className="rounded-xl border bg-card p-5">
          <h2 className="font-medium">Your documents</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Ask across one document or a whole batch. Answers cite the page they came from.
          </p>
          {bridgedFrom ? (
            <p className="mt-2 text-xs text-muted-foreground">
              Loaded from the Document OS: {bridgedFrom} — no re-upload needed.
            </p>
          ) : null}
          <div className="mt-4">
            <UploadDropzone
              accept="application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              multiple
              busy={busy}
              onFiles={(selected) => setFiles((current) => [...current, ...selected])}
              label="Add documents"
              hint="PDF, DOCX or TXT — add several to compare across files"
            />
          </div>

          {files.length > 0 ? (
            <ul className="mt-4 space-y-2">
              {files.map((file, index) => (
                <li key={`${file.name}-${index}`} className="flex items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-sm">
                  <span className="truncate">{file.name}</span>
                  <button
                    type="button"
                    className="text-xs text-muted-foreground hover:text-destructive"
                    onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}
                  >
                    remove
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="rounded-xl border bg-muted/30 p-4 text-xs text-muted-foreground">
          <p className="font-medium text-foreground">Try asking</p>
          <ul className="mt-2 space-y-1.5">
            <li>• What is the total amount and the due date?</li>
            <li>• Which pages mention termination or penalties?</li>
            <li>• Summarise the obligations of each party.</li>
            <li>• List every invoice number found in these files.</li>
          </ul>
        </div>
      </div>

      <div className="flex min-h-[560px] flex-col rounded-xl border bg-card">
        <div className="flex-1 space-y-4 p-5">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <MessageSquare className="h-8 w-8 text-muted-foreground" />
              <p className="mt-3 font-medium">Ask anything about your documents</p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                DOCNYX retrieves the relevant passages first, then answers using only those passages and cites the page
                numbers.
              </p>
            </div>
          ) : (
            messages.map((message, index) => (
              <div key={index} className={`flex gap-3 ${message.role === "user" ? "justify-end" : ""}`}>
                {message.role === "assistant" ? (
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Bot className="h-4 w-4" />
                  </div>
                ) : null}
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                    message.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted/60"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{message.content}</p>
                  {message.citations && message.citations.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {message.citations.map((citation) => (
                        <Badge key={`${citation.marker}-${citation.page}`} variant="outline" className="text-2xs">
                          page {citation.page}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                  {message.mode ? (
                    <p className="mt-2 text-2xs uppercase tracking-wide opacity-70">
                      {message.mode === "ai" ? "AI answer" : "Extractive answer (no AI key connected)"}
                    </p>
                  ) : null}
                </div>
                {message.role === "user" ? (
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted">
                    <User className="h-4 w-4" />
                  </div>
                ) : null}
              </div>
            ))
          )}
          {busy ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Reading your documents…
            </div>
          ) : null}
        </div>

        <div className="border-t p-4">
          {error ? <p className="mb-2 text-xs text-destructive">{error}</p> : null}
          {mode ? (
            <p className="mb-2 text-2xs uppercase tracking-wide text-muted-foreground">
              Answer mode: {mode === "ai" ? "AI, grounded in retrieved pages" : "deterministic extractive"}
            </p>
          ) : null}
          <div className="flex items-end gap-2">
            <Textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask a question about your documents…"
              className="min-h-[48px] resize-none"
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send();
                }
              }}
            />
            <Button onClick={send} disabled={busy || !question.trim()}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Send className="h-4 w-4 rtl:-scale-x-100" />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
