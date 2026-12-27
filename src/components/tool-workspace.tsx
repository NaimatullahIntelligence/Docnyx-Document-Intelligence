"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSession } from "@better-auth-ui/react";
import { UploadDropzone } from "@/components/upload-dropzone";
import { ExtractionTemplates } from "@/components/extraction-templates";
import { CopyButton } from "@/components/copy-button";
import { authClient } from "@/lib/auth-client";
import { useLibrary } from "@/lib/store";
import { usePersonalization } from "@/lib/personalization";
import { TOOL_SAMPLES } from "@/lib/samples";
import { datedDownloadName, extensionOf } from "@/lib/download";
import type { Tool } from "@/lib/tools/catalog";
import dynamic from "next/dynamic";

const SheetTrendChart = dynamic(() => import("@/components/sheet-trend-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full rounded-lg" />,
});

type OutputFile = { name: string; mime: string; data: string };

type ToolResponse = {
  ok: boolean;
  error?: string;
  files?: OutputFile[];
  warnings?: string[];
  meta?: Record<string, unknown>;
  result?: Record<string, unknown>;
  timingMs?: number;
};

type OptionValue = string | number | boolean;

export function ToolWorkspace({ tool }: { tool: Tool }) {
  const [files, setFiles] = useState<File[]>([]);
  const [options, setOptions] = useState<Record<string, OptionValue>>(() =>
    Object.fromEntries(tool.options.map((option) => [option.key, option.default])),
  );
  const [busy, setBusy] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);
  const [response, setResponse] = useState<ToolResponse | null>(null);
  const addEntry = useLibrary((state) => state.addEntry);
  const { data: session } = useSession(authClient);
  const pendingFiles = useLibrary((state) => state.pendingFiles);
  const setPendingFiles = useLibrary((state) => state.setPendingFiles);
  const recordVisit = usePersonalization((state) => state.recordVisit);

  useEffect(() => {
    recordVisit(tool.slug);
  }, [recordVisit, tool.slug]);

  useEffect(() => {
    if (pendingFiles.length > 0) {
      // One-shot handoff: pending files are consumed from the library
      // store exactly once and the store is cleared below; deriving
      // during render would risk double-consumption.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFiles((current) => (current.length === 0 ? pendingFiles : current));
      setPendingFiles([]);
    }
  }, [pendingFiles, setPendingFiles]);

  const ready = files.length > 0 && !busy;
  const needsTwo = tool.op === "compare";
  const isBatch = tool.endpoint === "batch";
  const sample = TOOL_SAMPLES[tool.slug];

  const acceptLabel = useMemo(() => {
    const map: Record<string, string> = {
      "application/pdf": "PDF",
      "image/jpeg": "JPG",
      "image/png": "PNG",
      "text/plain": "TXT",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX",
    };
    return tool.accept
      .split(",")
      .map((value) => map[value] ?? value)
      .join(", ");
  }, [tool.accept]);

  async function run(nextFiles?: File[]) {
    const selected = nextFiles ?? files;
    if (selected.length === 0 || busy) return;
    setBusy(true);
    setResponse(null);

    try {
      if (tool.client) {
        const { protectPdf, unlockPdf } = await import("@/lib/pdf/protect-client");
        const password = String(options.password ?? "");
        const input = new Uint8Array(await selected[0].arrayBuffer());
        const output =
          tool.client === "protect"
            ? await protectPdf(input, password)
            : await unlockPdf(input, password);
        setOptions((current) => ({ ...current, password: "" }));
        let binary = "";
        for (let i = 0; i < output.length; i += 0x8000) {
          binary += String.fromCharCode(...output.subarray(i, i + 0x8000));
        }
        setResponse({
          ok: true,
          files: [
            {
              name: tool.client === "protect" ? "docnyx-protected.pdf" : "docnyx-unlocked.pdf",
              mime: "application/pdf",
              data: btoa(binary),
            },
          ],
          meta: tool.client === "protect" ? { encryption: "AES-256" } : {},
          warnings: ["Processed entirely in your browser. Your file and password never left this device."],
        });
        addEntry({
          name: selected[0].name,
          tool: tool.slug,
          toolLabel: tool.name,
          size: selected[0].size,
          pages: null,
          status: "completed",
        });
        return;
      }
      const payload = await Promise.all(
        selected.map(async (file) => ({
          name: file.name,
          data: await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
            reader.onerror = () => reject(new Error("Could not read the file."));
            reader.readAsDataURL(file);
          }),
        })),
      );

      const op =
        tool.endpoint === "batch" ? String(options.operation ?? "pdfToDocx") : tool.op;

      const res = await fetch(`/api/${tool.endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op, files: payload, options }),
      });
      const data = (await res.json()) as ToolResponse;
      setResponse(data);

      const meta = data.meta ?? {};
      const entry = {
        name: selected.map((file) => file.name).join(" + "),
        tool: tool.slug,
        toolLabel: tool.name,
        size: selected.reduce((acc, file) => acc + file.size, 0),
        pages: typeof meta.pages === "number" ? meta.pages : null,
        status: data.ok ? ("completed" as const) : ("failed" as const),
        note: data.ok ? undefined : data.error,
      };
      if (session?.user) {
        void fetch("/api/documents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: entry.name,
            tool: entry.tool,
            toolLabel: entry.toolLabel,
            size: entry.size,
            pages: entry.pages,
            status: entry.status,
            note: entry.note ?? null,
          }),
        });
      } else {
        addEntry(entry);
      }
    } catch (error) {
      setResponse({ ok: false, error: error instanceof Error ? error.message : "Something went wrong." });
    } finally {
      setBusy(false);
    }
  }

  async function loadSample() {
    if (!sample || busy || loadingSample) return;
    setLoadingSample(true);
    try {
      const res = await fetch(sample.url);
      if (!res.ok) throw new Error("The sample could not be loaded.");
      const blob = await res.blob();
      const file = new File([blob], sample.fileName, { type: sample.mime });
      setFiles([file]);
      setResponse(null);
      await run([file]);
    } catch (error) {
      setResponse({ ok: false, error: error instanceof Error ? error.message : "The sample could not be loaded." });
    } finally {
      setLoadingSample(false);
    }
  }

  function download(file: OutputFile, index = 0, total = 1) {
    const bytes = Uint8Array.from(atob(file.data), (char) => char.charCodeAt(0));
    const blob = new Blob([bytes], { type: file.mime });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = datedDownloadName(tool.slug, extensionOf(file.name), { index, total });
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function reset() {
    setFiles([]);
    setResponse(null);
    setOptions(Object.fromEntries(tool.options.map((option) => [option.key, option.default])));
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      <div className="space-y-5">
        <div className="rounded-xl border bg-card p-5">
          <UploadDropzone
            accept={tool.accept}
            multiple={tool.multiple}
            busy={busy}
            onFiles={(selected) => {
              setFiles((current) => (tool.multiple ? [...current, ...selected] : selected));
              setResponse(null);
            }}
            hint={
              isBatch
                ? `${acceptLabel} — add as many files as you need`
                : `${acceptLabel} — ${tool.multiple ? "select one or more files" : "one file per job"}`
            }
          />

          {sample ? (
            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-dashed bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
              <span>No file handy? Try a synthetic sample — no real personal data.</span>
              <Button
                type="button"
                variant="link"
                size="xs"
                className="h-auto p-0 text-xs"
                onClick={() => void loadSample()}
                disabled={busy || loadingSample}
              >
                {loadingSample ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />
                ) : null}
                {sample.label}
              </Button>
            </div>
          ) : null}

          {files.length > 0 ? (
            <ul className="mt-4 space-y-2">
              {files.map((file, index) => (
                <li
                  key={`${file.name}-${index}`}
                  className="flex items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <FileText className="h-4 w-4 shrink-0 text-primary" />
                    <span className="truncate">{file.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {(file.size / 1024).toFixed(0)} KB
                    </span>
                  </span>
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

          {tool.options.length > 0 ? (
            <div className="mt-5 space-y-4 border-t pt-5">
              {tool.options.map((option) => (
                <div key={option.key} className="space-y-1.5">
                  {option.type === "toggle" ? (
                    <div className="flex items-center justify-between">
                      <Label htmlFor={option.key}>{option.label}</Label>
                      <Switch
                        id={option.key}
                        checked={Boolean(options[option.key])}
                        onCheckedChange={(checked) =>
                          setOptions((current) => ({ ...current, [option.key]: checked }))
                        }
                      />
                    </div>
                  ) : (
                    <>
                      <Label htmlFor={option.key}>{option.label}</Label>
                      {option.type === "select" ? (
                        <Select
                          value={String(options[option.key])}
                          onValueChange={(value) => setOptions((current) => ({ ...current, [option.key]: value }))}
                        >
                          <SelectTrigger id={option.key}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {option.choices?.map((choice) => (
                              <SelectItem key={choice.value} value={choice.value}>
                                {choice.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Input
                          id={option.key}
                          type={option.type === "number" || option.type === "range" ? "number" : "text"}
                          value={String(options[option.key] ?? "")}
                          min={option.min}
                          max={option.max}
                          onChange={(event) =>
                            setOptions((current) => ({
                              ...current,
                              [option.key]:
                                option.type === "number" || option.type === "range"
                                  ? Number(event.target.value)
                                  : event.target.value,
                            }))
                          }
                        />
                      )}
                      {option.help ? <p className="text-xs text-muted-foreground">{option.help}</p> : null}
                    </>
                  )}
                </div>
              ))}
            </div>
          ) : null}

          {tool.op === "extractFields" ? (
            <ExtractionTemplates
              schema={String(options.schema ?? "")}
              onSchemaChange={(value) => setOptions((current) => ({ ...current, schema: value }))}
            />
          ) : null}

          <div className="mt-6 flex gap-2">
            <Button className="flex-1" onClick={() => void run()} disabled={!ready || (needsTwo && files.length !== 2)}>
              {busy ? (
                <Loader2 className="me-2 h-4 w-4 animate-spin motion-reduce:animate-none" />
              ) : (
                <Sparkles className="me-2 h-4 w-4" />
              )}
              {busy ? "Processing" : needsTwo ? "Compare documents" : "Run tool"}
            </Button>
            <Button
              variant="outline"
              onClick={reset}
              disabled={busy || files.length === 0}
              aria-label="Reset and start over"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>

          {needsTwo ? (
            <p className="mt-2 text-xs text-muted-foreground">
              Add exactly two documents. The first file is treated as the original, the second as the revised version.
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-4" aria-live="polite" aria-busy={busy}>
        {busy && !response ? (
          <div className="rounded-xl border bg-card p-5" role="status">
            <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />
              Processing your document…
            </p>
            <div className="mt-4 space-y-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
        ) : !response ? (
          <div className="flex h-full min-h-[280px] items-center justify-center rounded-xl border border-dashed bg-muted/20 px-6 text-center text-sm text-muted-foreground">
            Results, warnings and download buttons appear here.
          </div>
        ) : (
          <ResultPanel response={response} onDownload={download} />
        )}
      </div>
    </div>
  );
}

function ResultPanel({
  response,
  onDownload,
}: {
  response: ToolResponse;
  onDownload: (file: OutputFile, index: number, total: number) => void;
}) {
  if (!response.ok) {
    return (
      <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-5">
        <p className="flex items-center gap-2 font-medium text-destructive">
          <AlertTriangle className="h-4 w-4" /> Processing failed
        </p>
        <p className="mt-2 text-sm text-muted-foreground">{response.error}</p>
      </div>
    );
  }

  const result = response.result ?? {};
  const meta = response.meta ?? {};

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-5">
        <p className="flex items-center gap-2 font-medium">
          <CheckCircle2 className="h-4 w-4 text-success" />
          Completed
          {typeof response.timingMs === "number" ? (
            <span className="text-xs font-normal text-muted-foreground">
              in {(response.timingMs / 1000).toFixed(1)}s
            </span>
          ) : null}
        </p>

        {Object.keys(meta).length > 0 ? (
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            {Object.entries(meta).map(([key, value]) => (
              <div key={key} className="rounded-lg bg-muted/40 px-3 py-2">
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">{key.replace(/([A-Z])/g, " $1")}</dt>
                <dd className="font-medium">{String(value)}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        {response.files?.length ? (
          <div className="mt-4 space-y-2">
            {response.files.map((file, index) => (
              <div key={file.name} className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
                <span className="flex min-w-0 items-center gap-2 text-sm">
                  <FileText className="h-4 w-4 shrink-0 text-primary" />
                  <span className="truncate">{file.name}</span>
                </span>
                <Button size="sm" onClick={() => onDownload(file, index, response.files?.length ?? 1)}>
                  <Download className="me-2 h-4 w-4" /> Download
                </Button>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {response.warnings?.map((warning) => (
        <div key={warning} className="rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm text-foreground">
          <p className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            {warning}
          </p>
        </div>
      ))}

      <StructuredResult result={result} />
    </div>
  );
}

function StructuredResult({ result }: { result: Record<string, unknown> }) {
  if (Array.isArray(result.items)) {
    return <BatchResult items={result.items as BatchItem[]} />;
  }

  if (Array.isArray(result.workbooks)) {
    return <SpreadsheetResult workbooks={result.workbooks as WorkbookAnalysis[]} />;
  }

  if (typeof result.summary === "string") {
    return (
      <div className="rounded-xl border bg-card p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Summary</span>
          <div className="flex items-center gap-2">
            {typeof result.mode === "string" ? (
              <Badge variant="secondary">
                {result.mode === "ai" ? "AI summary" : "Extractive summary"}
              </Badge>
            ) : null}
            <CopyButton value={result.summary} size="xs" variant="ghost" />
          </div>
        </div>
        <p className="text-sm leading-relaxed whitespace-pre-wrap">{result.summary}</p>
      </div>
    );
  }

  if (Array.isArray(result.tables)) {
    const tables = result.tables as {
      page: number;
      columns: number;
      rows: string[][];
      confidence?: number;
      method?: string;
    }[];
    if (tables.length === 0) return null;
    return (
      <div className="space-y-4">
        {tables.map((table, index) => (
          <div key={index} className="rounded-xl border bg-card p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <span>
                  Table {index + 1} — page {table.page} — {table.columns} columns
                </span>
                {typeof table.confidence === "number" ? (
                  <Badge variant="secondary" className="text-2xs">
                    confidence {(table.confidence * 100).toFixed(0)}%
                  </Badge>
                ) : null}
                {table.method ? (
                  <Badge variant="outline" className="text-2xs">
                    {table.method === "ai"
                      ? "AI checked"
                      : table.method === "rules"
                        ? "ruled grid"
                        : "aligned columns"}
                  </Badge>
                ) : null}
              </p>
              <CopyButton
                value={table.rows.map((row) => row.join("\t")).join("\n")}
                label="Copy table"
                ariaLabel={`Copy table ${index + 1} as tab-separated text`}
                size="xs"
                variant="ghost"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <tbody>
                  {table.rows.map((row, rowIndex) => (
                    <tr key={rowIndex} className={rowIndex === 0 ? "bg-muted/50 font-medium" : "border-t"}>
                      {row.map((cell, cellIndex) => (
                        <td key={cellIndex} className="px-2 py-1.5 align-top">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (Array.isArray(result.entities)) {
    const entities = result.entities as { type: string; value: string; page: number; context: string }[];
    if (entities.length === 0) return null;
    const grouped = entities.reduce<Record<string, typeof entities>>((acc, entity) => {
      (acc[entity.type] ??= []).push(entity);
      return acc;
    }, {});
    return (
      <div className="space-y-4">
        {Object.entries(grouped).map(([type, items]) => (
          <div key={type} className="rounded-xl border bg-card p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {type.replace(/_/g, " ")} ({items.length})
              </p>
              <CopyButton
                value={items.map((item) => item.value).join("\n")}
                label="Copy all"
                ariaLabel={`Copy all ${type.replace(/_/g, " ")}`}
                size="xs"
                variant="ghost"
              />
            </div>
            <ul className="space-y-2">
              {items.slice(0, 40).map((item, index) => (
                <li key={index} className="text-sm">
                  <span className="font-medium">{item.value}</span>
                  <Badge variant="outline" className="ms-2 text-2xs">
                    page {item.page}
                  </Badge>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.context}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    );
  }

  if (Array.isArray(result.fields)) {
    const fields = result.fields as { field: string; value: string; page: number | null; confidence?: number }[];
    return (
      <div className="rounded-xl border bg-card p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Extracted fields</span>
          <CopyButton value={JSON.stringify(fields, null, 2)} label="Copy JSON" size="xs" variant="ghost" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-muted/50 text-start">
                <th className="px-2 py-2 font-medium">Field</th>
                <th className="px-2 py-2 font-medium">Value</th>
                <th className="px-2 py-2 font-medium">Source</th>
              </tr>
            </thead>
            <tbody>
              {fields.map((field) => (
                <tr key={field.field} className="border-t">
                  <td className="px-2 py-2 font-medium">{field.field}</td>
                  <td className="px-2 py-2">{field.value || <span className="text-muted-foreground">not found</span>}</td>
                  <td className="px-2 py-2 text-muted-foreground">
                    {field.page ? `page ${field.page}` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (result.diff && typeof result.diff === "object") {
    const diff = result.diff as {
      modified: { before: string; after: string; pageBefore: number; pageAfter: number }[];
      added: { text: string; page: number }[];
      removed: { text: string; page: number }[];
      summary: string;
    };
    return (
      <div className="space-y-4">
        <div className="rounded-xl border bg-card p-4 text-sm font-medium">{diff.summary}</div>
        {diff.modified.map((item, index) => (
          <div key={`m${index}`} className="rounded-xl border bg-card p-4 text-sm">
            <p className="text-destructive line-through">{item.before}</p>
            <p className="mt-1 text-success">{item.after}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              page {item.pageBefore} → page {item.pageAfter}
            </p>
          </div>
        ))}
        {diff.added.slice(0, 20).map((item, index) => (
          <div key={`a${index}`} className="rounded-xl border border-success/30 bg-success/10 p-4 text-sm">
            <span className="text-success">{item.text}</span>
            <span className="ms-2 text-xs text-muted-foreground">page {item.page}</span>
          </div>
        ))}
        {diff.removed.slice(0, 20).map((item, index) => (
          <div key={`r${index}`} className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm">
            <span className="line-through">{item.text}</span>
            <span className="ms-2 text-xs text-muted-foreground">page {item.page}</span>
          </div>
        ))}
      </div>
    );
  }

  if (typeof result.category === "string") {
    return (
      <div className="rounded-xl border bg-card p-5">
        <p className="text-sm text-muted-foreground">Detected type</p>
        <p className="mt-1 text-lg font-semibold">{result.category}</p>
        {typeof result.confidence === "number" ? (
          <p className="mt-1 text-xs text-muted-foreground">
            Confidence {(result.confidence * 100).toFixed(0)}%
          </p>
        ) : null}
        {typeof result.reasoning === "string" ? (
          <p className="mt-3 text-sm text-muted-foreground">{result.reasoning}</p>
        ) : null}
      </div>
    );
  }

  if (Array.isArray(result.pages) && typeof result.averageConfidence === "number") {
    const pages = result.pages as {
      number: number;
      text: string;
      confidence: number;
      source?: string;
      engine?: string;
      marks?: { kind: string; confidence: number }[];
    }[];
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            Average OCR confidence: {(result.averageConfidence as number).toFixed(1)}%
            {typeof result.aiPages === "number" && result.aiPages > 0
              ? ` · ${result.aiPages} page${result.aiPages === 1 ? "" : "s"} via AI vision`
              : ""}
            {typeof result.tables === "number" && result.tables > 0
              ? ` · ${result.tables} table${result.tables === 1 ? "" : "s"} detected (see XLSX/CSV)`
              : ""}
          </p>
          <CopyButton value={pages.map((page) => page.text).join("\n\n")} label="Copy all text" size="xs" variant="outline" />
        </div>
        {pages.map((page) => {
          const stamps = (page.marks ?? []).filter((mark) => mark.kind === "stamp").length;
          const signatures = (page.marks ?? []).filter((mark) => mark.kind === "signature").length;
          return (
            <div key={page.number} className="rounded-xl border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Page {page.number} —{" "}
                  {page.engine === "ai"
                    ? "AI vision"
                    : page.source === "native"
                      ? "native text"
                      : `confidence ${page.confidence.toFixed(0)}%`}
                  {stamps > 0 ? ` · ${stamps} stamp${stamps === 1 ? "" : "s"}` : ""}
                  {signatures > 0 ? ` · ${signatures} signature${signatures === 1 ? "" : "s"}` : ""}
                </p>
                <CopyButton
                  value={page.text}
                  label="Copy page"
                  ariaLabel={`Copy text from page ${page.number}`}
                  size="xs"
                  variant="ghost"
                />
              </div>
              <p className="mt-2 text-sm whitespace-pre-wrap">{page.text.trim() || "(no text detected)"}</p>
            </div>
          );
        })}
      </div>
    );
  }

  if (typeof result.translation === "string") {
    return (
      <div className="rounded-xl border bg-card p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Translation</span>
          <CopyButton value={result.translation} size="xs" variant="ghost" />
        </div>
        <p className="text-sm leading-relaxed whitespace-pre-wrap">{result.translation}</p>
      </div>
    );
  }

  return null;
}


type BatchItem = {
  name: string;
  status: "completed" | "failed";
  outputs: { name: string; mime: string; size: number }[];
  warnings: string[];
  meta: Record<string, unknown>;
  error?: string;
  timingMs: number;
};

function BatchResult({ items }: { items: BatchItem[] }) {
  const completed = items.filter((item) => item.status === "completed").length;
  return (
    <div className="rounded-xl border bg-card p-5">
      <p className="font-medium">
        {completed} of {items.length} file(s) processed
      </p>
      <ul className="mt-4 space-y-2">
        {items.map((item) => (
          <li key={item.name} className="rounded-lg border bg-muted/30 px-3 py-2 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2">
                {item.status === "completed" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />
                )}
                <span className="truncate">{item.name}</span>
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {item.status === "completed"
                  ? `${item.outputs.length} file(s) · ${(item.timingMs / 1000).toFixed(1)}s`
                  : item.error}
              </span>
            </div>
            {item.warnings.map((warning) => (
              <p key={warning} className="mt-1 text-xs text-warning">
                {warning}
              </p>
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}

type SheetAnalysis = {
  name: string;
  rowCount: number;
  columnCount: number;
  columns: {
    name: string;
    type: string;
    count: number;
    missing: number;
    unique: number;
    numbers?: { sum: number; mean: number; median: number; min: number; max: number; stdDev: number };
    topValues?: { value: string; count: number }[];
  }[];
  anomalies: { row: number; column: string; value: number; zScore: number }[];
  duplicateRows: { row: number; count: number }[];
  completeness: number;
  timeSeries?: { label: string; value: number }[];
};

type WorkbookAnalysis = { fileName: string; sheets: SheetAnalysis[] };

function SpreadsheetResult({ workbooks }: { workbooks: WorkbookAnalysis[] }) {
  return (
    <div className="space-y-4">
      {workbooks.map((workbook) => (
        <div key={workbook.fileName} className="space-y-4">
          <p className="text-sm font-medium">{workbook.fileName}</p>
          {workbook.sheets.map((sheet) => (
            <div key={sheet.name} className="rounded-xl border bg-card p-5">
              <div className="flex flex-wrap items-center gap-3">
                <p className="font-medium">{sheet.name}</p>
                <Badge variant="secondary">
                  {sheet.rowCount} rows · {sheet.columnCount} columns
                </Badge>
                <Badge variant="outline">{Math.round(sheet.completeness * 100)}% complete</Badge>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-muted/50 text-start">
                      <th className="px-2 py-2 font-medium">Column</th>
                      <th className="px-2 py-2 font-medium">Type</th>
                      <th className="px-2 py-2 font-medium">Missing</th>
                      <th className="px-2 py-2 font-medium">Unique</th>
                      <th className="px-2 py-2 font-medium">Mean</th>
                      <th className="px-2 py-2 font-medium">Sum</th>
                      <th className="px-2 py-2 font-medium">Min / Max</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sheet.columns.map((column) => (
                      <tr key={column.name} className="border-t">
                        <td className="px-2 py-2 font-medium">{column.name}</td>
                        <td className="px-2 py-2 text-muted-foreground">{column.type}</td>
                        <td className="px-2 py-2">{column.missing}</td>
                        <td className="px-2 py-2">{column.unique}</td>
                        <td className="px-2 py-2">{column.numbers ? column.numbers.mean : "—"}</td>
                        <td className="px-2 py-2">{column.numbers ? column.numbers.sum : "—"}</td>
                        <td className="px-2 py-2">
                          {column.numbers ? `${column.numbers.min} / ${column.numbers.max}` : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {sheet.timeSeries && sheet.timeSeries.length > 1 ? (
                <div className="mt-5 h-56 rounded-lg border bg-background p-2">
                  <SheetTrendChart data={sheet.timeSeries} />
                </div>
              ) : null}

              {sheet.anomalies.length > 0 ? (
                <div className="mt-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Anomalies (|z| ≥ 3)
                  </p>
                  <ul className="mt-2 space-y-1 text-sm">
                    {sheet.anomalies.slice(0, 10).map((anomaly, index) => (
                      <li key={index}>
                        Row {anomaly.row} · {anomaly.column}: {anomaly.value}{" "}
                        <span className="text-xs text-muted-foreground">(z = {anomaly.zScore})</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {sheet.duplicateRows.length > 0 ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  {sheet.duplicateRows.length} duplicate row group(s) detected.
                </p>
              ) : null}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
