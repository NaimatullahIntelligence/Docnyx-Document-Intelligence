"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CircleDashed,
  Download,
  FileText,
  Layers,
  ListChecks,
  Loader2,
  ScanText,
  Sparkles,
  Tags,
  X,
} from "lucide-react";
import { useSession } from "@better-auth-ui/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { UploadDropzone } from "@/components/upload-dropzone";
import { UploadQueue } from "@/components/upload-queue";
import { authClient } from "@/lib/auth-client";
import { useLibrary } from "@/lib/store";
import { datedDownloadName, extensionOf } from "@/lib/download";
import {
  DOC_TYPE_LABELS,
  analyzeOsDocument,
  type OsAnalysis,
  type OsSuggestion,
} from "@/lib/os/classify";
import { stashChatBridge } from "@/lib/os/chat-bridge";

type ApiDoc = {
  id: string;
  name: string;
  mime: string;
  size: number;
  needsOcr: boolean;
  pages: number;
  extracted: boolean;
  error?: string;
  preview: string;
  analysis: OsAnalysis;
};

type OutputFile = { name: string; mime: string; data: string };

type ActionResult = {
  ok: boolean;
  error?: string;
  warnings?: string[];
  files?: OutputFile[];
  result?: Record<string, unknown>;
  cv?: Record<string, unknown>;
  notes?: string[];
  cvId?: string;
  id?: string;
};

type WorkspaceDoc = {
  key: string;
  file: File;
  data: string;
  mime: string;
  name: string;
  status: "analyzing" | "ready" | "error";
  error?: string;
  needsOcr: boolean;
  pages: number;
  analysis: OsAnalysis;
  ocrApplied: boolean;
  busyAction: string | null;
  action: { id: string; label: string; response: ActionResult } | null;
};

const ACCEPT = "application/pdf,.docx,.xlsx,.csv,.txt,.md,.json,image/jpeg,image/png";

function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });
}

async function postJson(path: string, body: unknown): Promise<ActionResult> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await response.json()) as ActionResult;
  if (!response.ok && !data.error) data.error = `Request failed (${response.status}).`;
  return data;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 102.4) / 10} KB`;
  return `${Math.round(bytes / 104857.6) / 10} MB`;
}

function emptyAnalysis(name: string, mime: string): OsAnalysis {
  return analyzeOsDocument({ name, mime, text: "" });
}

export function DocumentOs() {
  const { data: session } = useSession(authClient);
  const addEntry = useLibrary((state) => state.addEntry);
  const [docs, setDocs] = useState<WorkspaceDoc[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [analysing, setAnalysing] = useState(false);

  const selected = useMemo(() => docs.find((doc) => doc.key === selectedKey) ?? docs[0] ?? null, [docs, selectedKey]);

  function recordJob(doc: WorkspaceDoc, label: string, ok: boolean, note?: string) {
    const entry = {
      name: doc.name,
      tool: "document-os",
      toolLabel: `Workspace · ${label}`,
      size: doc.file.size,
      pages: doc.pages || null,
      status: ok ? ("completed" as const) : ("failed" as const),
      note,
    };
    addEntry(entry);
    if (session?.user) {
      void fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...entry, note: note ?? null }),
      });
    }
  }

  async function addFiles(files: File[]) {
    if (files.length === 0) return;
    setAnalysing(true);
    const prepared = await Promise.all(
      files.map(async (file) => ({ key: crypto.randomUUID(), file, data: await readBase64(file) })),
    );
    const fresh: WorkspaceDoc[] = prepared.map((item) => ({
      key: item.key,
      file: item.file,
      data: item.data,
      mime: item.file.type,
      name: item.file.name,
      status: "analyzing",
      needsOcr: false,
      pages: 0,
      analysis: emptyAnalysis(item.file.name, item.file.type),
      ocrApplied: false,
      busyAction: null,
      action: null,
    }));
    setDocs((current) => [...current, ...fresh]);
    setSelectedKey((current) => current ?? fresh[0]?.key ?? null);

    try {
      const response = await fetch("/api/os", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files: prepared.map((item) => ({ name: item.file.name, data: item.data })) }),
      });
      const data = (await response.json()) as { ok: boolean; documents?: ApiDoc[]; error?: string };
      if (!data.ok || !data.documents) throw new Error(data.error ?? "The document could not be analysed.");
      const byKey = new Map(fresh.map((doc, index) => [doc.key, data.documents?.[index] ?? null]));
      setDocs((current) =>
        current.map((doc) => {
          const result = byKey.get(doc.key);
          if (!result) return doc;
          return {
            ...doc,
            status: "ready" as const,
            mime: result.mime,
            needsOcr: result.needsOcr,
            pages: result.pages,
            analysis: result.analysis,
            error: result.error,
          };
        }),
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "The document could not be analysed.";
      setDocs((current) =>
        current.map((doc) =>
          fresh.some((item) => item.key === doc.key) ? { ...doc, status: "error" as const, error: message } : doc,
        ),
      );
    } finally {
      setAnalysing(false);
    }
  }

  function removeDoc(key: string) {
    setDocs((current) => current.filter((doc) => doc.key !== key));
    setSelectedKey((current) => (current === key ? null : current));
  }

  function applyAction(key: string, update: (doc: WorkspaceDoc) => WorkspaceDoc) {
    setDocs((current) => current.map((doc) => (doc.key === key ? update(doc) : doc)));
  }

  function download(file: OutputFile) {
    const bytes = Uint8Array.from(atob(file.data), (char) => char.charCodeAt(0));
    const blob = new Blob([bytes], { type: file.mime });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = datedDownloadName("workspace", extensionOf(file.name));
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function runAction(doc: WorkspaceDoc, suggestion: OsSuggestion) {
    if (doc.busyAction) return;
    applyAction(doc.key, (current) => ({ ...current, busyAction: suggestion.id, action: null }));
    try {
      const file = [{ name: doc.name, data: doc.data }];
      let response: ActionResult;

      if (suggestion.kind === "cv") {
        response = await postJson("/api/cv/parse", {
          files: file,
          name: doc.name.replace(/\.[^.]+$/, ""),
        });
        const cv = response.cv;
        if (response.ok && cv) {
          const save = await postJson("/api/cv/versions", {
            name: typeof cv.name === "string" && cv.name ? cv.name : doc.name.replace(/\.[^.]+$/, ""),
            templateId: typeof cv.templateId === "string" ? cv.templateId : "modern-single",
            cv,
          });
          if (save.ok && typeof save.id === "string") response.cvId = save.id;
        }
      } else {
        const endpoint = suggestion.endpoint ?? "convert";
        const body: Record<string, unknown> = { op: suggestion.op, files: file };
        if (suggestion.options) body.options = suggestion.options;
        response = await postJson(`/api/${endpoint}`, body);
      }

      if (!response.ok) throw new Error(response.error ?? "The action could not be completed.");

      if (suggestion.kind === "ocr") {
        const pages = (response.result?.pages as { text: string }[] | undefined) ?? [];
        const text = pages.map((page) => page.text).join("\n\n");
        const searchable = response.files?.find((item) => item.mime === "application/pdf");
        const analysis = analyzeOsDocument({
          name: doc.name,
          mime: searchable?.mime ?? doc.mime,
          text,
          pages: pages.length || doc.pages,
          needsOcr: false,
        });
        applyAction(doc.key, (current) => ({
          ...current,
          data: searchable?.data ?? current.data,
          mime: searchable?.mime ?? current.mime,
          needsOcr: false,
          pages: pages.length || current.pages,
          analysis,
          ocrApplied: true,
          busyAction: null,
          action: { id: suggestion.id, label: suggestion.label, response },
        }));
        recordJob(doc, suggestion.label, true);
      } else {
        applyAction(doc.key, (current) => ({
          ...current,
          busyAction: null,
          action: { id: suggestion.id, label: suggestion.label, response },
        }));
        recordJob(doc, suggestion.label, true);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "The action could not be completed.";
      applyAction(doc.key, (current) => ({
        ...current,
        busyAction: null,
        action: { id: suggestion.id, label: suggestion.label, response: { ok: false, error: message } },
      }));
      recordJob(doc, suggestion.label, false, message);
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Add documents</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Drop files once. DOCNYX extracts text, classifies each document and suggests the next step — nothing runs
              until you choose an action.
            </p>
          </div>
          {docs.length > 0 ? (
            <Badge variant="outline" className="text-2xs">
              {docs.length} in workspace
            </Badge>
          ) : null}
        </div>
        <div className="mt-4">
          <UploadDropzone
            accept={ACCEPT}
            multiple
            busy={analysing}
            onFiles={(files) => void addFiles(files)}
            label={docs.length ? "Add more documents" : "Drop a document to begin"}
            hint="PDF, DOCX, XLSX, CSV, TXT or an image — up to 8 files, 25 MB each"
          />
          <UploadQueue
            items={docs.map((doc) => ({
              key: doc.key,
              name: doc.name,
              size: doc.file.size,
              state:
                doc.status === "ready"
                  ? ("done" as const)
                  : doc.status === "error"
                    ? ("failed" as const)
                    : ("converting" as const),
            }))}
            onRetry={(key) => {
              const doc = docs.find((item) => item.key === key);
              if (doc) {
                removeDoc(key);
                void addFiles([doc.file]);
              }
            }}
            onClearCompleted={() =>
              setDocs((current) => current.filter((doc) => doc.status !== "ready"))
            }
          />
        </div>
      </section>

      {docs.length === 0 ? (
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: FileText, title: "Intake", body: "One place for every file in the job." },
            { icon: ScanText, title: "Extract", body: "Native text layer, or OCR when a scan has none." },
            { icon: Tags, title: "Classify", body: "Invoice, CV, contract, report and more." },
            { icon: ListChecks, title: "Act", body: "Convert, summarize, extract, or open as a CV." },
          ].map((step) => (
            <div key={step.title} className="rounded-xl border bg-card p-4">
              <step.icon className="size-5 text-primary" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium">{step.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{step.body}</p>
            </div>
          ))}
        </section>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)] lg:items-start">
          <aside className="space-y-2">
            <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Documents</h2>
            <ul className="space-y-2">
              {docs.map((doc) => {
                const active = selected?.key === doc.key;
                return (
                  <li key={doc.key}>
                    <div
                      className={[
                        "group flex items-start gap-2 rounded-xl border p-3 transition-colors",
                        active ? "border-primary/40 bg-accent" : "border-border bg-card hover:border-ring/40",
                      ].join(" ")}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedKey(doc.key)}
                        className="min-w-0 flex-1 text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <p className="truncate text-sm font-medium">{doc.name}</p>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                          {doc.status === "analyzing" ? (
                            <Loader2 className="size-3 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                          ) : null}
                          {doc.status === "ready" ? doc.analysis.typeLabel : doc.status === "error" ? "Failed" : "Analyzing"}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeDoc(doc.key)}
                        aria-label={`Remove ${doc.name}`}
                        className="rounded-sm p-1 text-muted-foreground transition-colors hover:text-destructive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </aside>

          {selected ? <PipelinePanel key={selected.key} doc={selected} onRun={runAction} onDownload={download} /> : null}
        </div>
      )}
    </div>
  );
}

function StepRow({
  icon: Icon,
  title,
  state,
  children,
}: {
  icon: typeof FileText;
  title: string;
  state: "done" | "pending" | "warn";
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3 border-b py-4 last:border-b-0">
      <div className="mt-0.5 shrink-0">
        {state === "done" ? (
          <CheckCircle2 className="size-5 text-success" aria-hidden="true" />
        ) : state === "warn" ? (
          <AlertTriangle className="size-5 text-warning" aria-hidden="true" />
        ) : (
          <CircleDashed className="size-5 text-muted-foreground" aria-hidden="true" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-sm font-medium">
          <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
          {title}
        </p>
        <div className="mt-2 text-sm text-muted-foreground">{children}</div>
      </div>
    </div>
  );
}

function PipelinePanel({
  doc,
  onRun,
  onDownload,
}: {
  doc: WorkspaceDoc;
  onRun: (doc: WorkspaceDoc, suggestion: OsSuggestion) => Promise<void>;
  onDownload: (file: OutputFile) => void;
}) {
  const analysis = doc.analysis;
  const hasText = analysis.stats.words > 0;
  const busy = Boolean(doc.busyAction);

  return (
    <div className="rounded-2xl border bg-card shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b p-5">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold">{doc.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {formatBytes(doc.file.size)}
            {doc.pages > 0 ? ` · ${doc.pages} page${doc.pages === 1 ? "" : "s"}` : ""}
            {doc.ocrApplied ? " · OCR applied" : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="text-2xs">
            {analysis.typeLabel}
          </Badge>
          <Badge variant={analysis.confidence >= 60 ? "secondary" : "outline"} className="text-2xs">
            {analysis.confidence}% confidence
          </Badge>
        </div>
      </div>

      <div className="px-5">
        <StepRow icon={FileText} title="Intake" state="done">
          <span className="break-all">{doc.mime || "Unknown type"}</span>
        </StepRow>

        <StepRow icon={ScanText} title="Text extraction" state={doc.needsOcr ? "warn" : hasText ? "done" : "pending"}>
          {doc.needsOcr ? (
            <span>No text layer detected. Run OCR to make this document searchable, then continue.</span>
          ) : hasText ? (
            <span>
              {analysis.stats.words.toLocaleString()} words · {analysis.stats.characters.toLocaleString()} characters ·{" "}
              {analysis.stats.language === "unknown" ? "language unknown" : analysis.stats.language.toUpperCase()}
            </span>
          ) : (
            <span>No readable text yet.</span>
          )}
          {doc.error ? <p className="mt-1 text-xs text-destructive">{doc.error}</p> : null}
        </StepRow>

        <StepRow icon={Tags} title="Classification" state={analysis.type === "unknown" ? "warn" : "done"}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-foreground">{DOC_TYPE_LABELS[analysis.type]}</span>
            <span className="text-xs">· {analysis.confidence}% match</span>
          </div>
          <Progress value={analysis.confidence} className="mt-2 h-1.5 max-w-xs" />
          {analysis.signals.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {analysis.signals.map((signal) => (
                <Badge key={signal} variant="outline" className="text-2xs font-normal">
                  {signal}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-xs">No strong signals; the actions below still work.</p>
          )}
        </StepRow>

        <StepRow icon={Layers} title="Extracted fields" state={analysis.fields.length ? "done" : "pending"}>
          {analysis.fields.length === 0 ? (
            <span>No structured fields were found in the readable text.</span>
          ) : (
            <dl className="grid gap-2 sm:grid-cols-2">
              {analysis.fields.map((field) => (
                <div key={field.label} className="rounded-lg border bg-muted/30 px-3 py-2">
                  <dt className="text-2xs uppercase tracking-wide text-muted-foreground">{field.label}</dt>
                  <dd className="mt-0.5 break-words text-sm text-foreground">{field.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </StepRow>

        <StepRow icon={Sparkles} title="Suggested actions" state="done">
          <p className="mb-3 text-xs">
            Choose one. Nothing leaves this page until you do — and each result can be downloaded or saved to your library.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {analysis.suggestions.map((suggestion) => {
              const running = doc.busyAction === suggestion.id;
              const content = (
                <>
                  <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                    {running ? (
                      <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                    ) : suggestion.kind === "link" ? (
                      <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                    ) : (
                      <Sparkles className="size-3.5" aria-hidden="true" />
                    )}
                    {suggestion.label}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">{suggestion.description}</span>
                </>
              );
              if (suggestion.href) {
                return (
                  <Link
                    key={suggestion.id}
                    href={suggestion.href}
                    onClick={
                      suggestion.kind === "chat"
                        ? () => {
                            // Chat-OS bridge: hand the working file + OS
                            // context to /chat so nothing re-uploads.
                            stashChatBridge({
                              name: doc.name,
                              mime: doc.mime,
                              data: doc.data,
                              docType: analysis.typeLabel,
                              fields: analysis.fields.map((field) => ({
                                label: field.label,
                                value: field.value,
                              })),
                              source: "document-os",
                            });
                          }
                        : undefined
                    }
                    className="rounded-xl border bg-background p-3 text-start transition-colors hover:border-primary/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {content}
                  </Link>
                );
              }
              return (
                <button
                  key={suggestion.id}
                  type="button"
                  disabled={busy}
                  onClick={() => void onRun(doc, suggestion)}
                  className="rounded-xl border bg-background p-3 text-start transition-colors hover:border-primary/30 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {content}
                </button>
              );
            })}
          </div>
        </StepRow>
      </div>

      {doc.action ? (
        <div className="border-t p-5">
          <ActionOutput label={doc.action.label} response={doc.action.response} onDownload={onDownload} />
        </div>
      ) : null}
    </div>
  );
}

function ActionOutput({
  label,
  response,
  onDownload,
}: {
  label: string;
  response: ActionResult;
  onDownload: (file: OutputFile) => void;
}) {
  if (!response.ok) {
    return (
      <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {response.error ?? "The action failed."}
      </p>
    );
  }

  const files = response.files ?? [];
  const result = response.result ?? {};
  const summary = typeof result.summary === "string" ? result.summary : null;
  const tables = Array.isArray(result.tables) ? (result.tables as { page?: number; rows?: string[][] }[]) : null;
  const fields = result.fields;
  const cvLink = response.cvId ? `/cv/builder?cv=${response.cvId}` : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
        <p className="text-sm font-medium">{label} complete</p>
      </div>

      {response.warnings?.length ? (
        <ul className="space-y-1 rounded-lg border border-warning/30 bg-warning/5 p-3 text-xs text-muted-foreground">
          {response.warnings.map((warning) => (
            <li key={warning}>— {warning}</li>
          ))}
        </ul>
      ) : null}

      {summary ? (
        <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-lg border bg-muted/30 p-3 text-xs leading-relaxed text-foreground">
          {summary}
        </pre>
      ) : null}

      {tables && tables.length > 0 ? (
        <div className="space-y-3">
          {tables.slice(0, 3).map((table, index) => (
            <div key={index} className="overflow-x-auto rounded-lg border">
              <p className="border-b bg-muted/30 px-3 py-1.5 text-2xs uppercase tracking-wide text-muted-foreground">
                Table {index + 1}
                {table.page ? ` · page ${table.page}` : ""}
              </p>
              <table className="w-full text-xs">
                <tbody>
                  {(table.rows ?? []).slice(0, 8).map((row, rowIndex) => (
                    <tr key={rowIndex} className="border-b last:border-b-0">
                      {row.slice(0, 6).map((cell, cellIndex) => (
                        <td key={cellIndex} className="px-2 py-1.5 align-top text-muted-foreground">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      ) : null}

      {fields ? <FieldsView fields={fields} /> : null}

      {cvLink ? (
        <Button asChild size="sm">
          <Link href={cvLink}>
            Open in the CV builder <ArrowRight className="size-4 rtl:rotate-180" />
          </Link>
        </Button>
      ) : null}

      {response.notes?.length ? (
        <ul className="space-y-1 text-xs text-muted-foreground">
          {response.notes.map((note) => (
            <li key={note}>— {note}</li>
          ))}
        </ul>
      ) : null}

      {files.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {files.map((file) => (
            <Button key={file.name} type="button" variant="outline" size="sm" onClick={() => onDownload(file)}>
              <Download className="size-4" aria-hidden="true" />
              {file.name}
            </Button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function FieldsView({ fields }: { fields: unknown }) {
  let pairs: { label: string; value: string }[] = [];
  if (Array.isArray(fields)) {
    pairs = fields.map((item) => {
      if (item && typeof item === "object") {
        const record = item as Record<string, unknown>;
        const label = String(record.field ?? record.name ?? record.label ?? "Field");
        const value = String(record.value ?? record.text ?? "");
        return { label, value };
      }
      return { label: "Field", value: String(item) };
    });
  } else if (fields && typeof fields === "object") {
    pairs = Object.entries(fields as Record<string, unknown>).map(([key, value]) => {
      const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : null;
      return { label: key, value: String(raw?.value ?? raw?.text ?? value ?? "") };
    });
  }
  pairs = pairs.filter((pair) => pair.value.trim().length > 0);
  if (pairs.length === 0) {
    return <p className="text-xs text-muted-foreground">No fields were matched in this document.</p>;
  }
  return (
    <dl className="grid gap-2 sm:grid-cols-2">
      {pairs.map((pair) => (
        <div key={pair.label} className="rounded-lg border bg-muted/30 px-3 py-2">
          <dt className="text-2xs uppercase tracking-wide text-muted-foreground">{pair.label}</dt>
          <dd className="mt-0.5 break-words text-sm text-foreground">{pair.value}</dd>
        </div>
      ))}
    </dl>
  );
}
