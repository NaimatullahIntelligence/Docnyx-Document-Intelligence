"use client";

import { useState } from "react";
import { Download, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSession } from "@better-auth-ui/react";
import { useLibrary } from "@/lib/store";
import { authClient } from "@/lib/auth-client";

type Section = {
  heading: string;
  body: string;
  bullets: string;
};

type ChartDraft = {
  title: string;
  type: "bar" | "line" | "pie";
  labels: string;
  values: string;
};

type OutputFile = { name: string; mime: string; data: string };

type GenerateResponse = {
  ok: boolean;
  error?: string;
  files?: OutputFile[];
  warnings?: string[];
  timingMs?: number;
};

const FORMATS = [
  { value: "docx", label: "Word (.docx)" },
  { value: "xlsx", label: "Excel (.xlsx)" },
  { value: "pptx", label: "PowerPoint (.pptx)" },
  { value: "pdf", label: "PDF (.pdf)" },
];

const THEMES = [
  { value: "corporate", label: "Corporate (navy)" },
  { value: "minimal", label: "Minimal (charcoal)" },
  { value: "mono", label: "Mono (grey)" },
];

const CHART_TYPES = [
  { value: "bar", label: "Bar" },
  { value: "line", label: "Line" },
  { value: "pie", label: "Pie" },
];

export function DocumentGenerator() {
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [company, setCompany] = useState("");
  const [reference, setReference] = useState("");
  const [date, setDate] = useState("");
  const [format, setFormat] = useState("docx");
  const [theme, setTheme] = useState("corporate");
  const [tableOfContents, setTableOfContents] = useState(false);
  const [sections, setSections] = useState<Section[]>([{ heading: "", body: "", bullets: "" }]);
  const [headers, setHeaders] = useState("");
  const [rows, setRows] = useState("");
  const [charts, setCharts] = useState<ChartDraft[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [result, setResult] = useState<OutputFile | null>(null);
  const addEntry = useLibrary((state) => state.addEntry);
  const { data: session } = useSession(authClient);

  function updateSection(index: number, patch: Partial<Section>) {
    setSections((current) => current.map((section, i) => (i === index ? { ...section, ...patch } : section)));
  }

  function removeSection(index: number) {
    setSections((current) => (current.length === 1 ? current : current.filter((_, i) => i !== index)));
  }

  function updateChart(index: number, patch: Partial<ChartDraft>) {
    setCharts((current) => current.map((chart, i) => (i === index ? { ...chart, ...patch } : chart)));
  }

  function removeChart(index: number) {
    setCharts((current) => current.filter((_, i) => i !== index));
  }

  async function generate() {
    if (!title.trim()) {
      setError("Give the document a title.");
      return;
    }
    setBusy(true);
    setError(null);
    setWarnings([]);
    setResult(null);

    try {
      const tableHeaders = headers.split("\t").map((value) => value.trim()).filter(Boolean);
      const tableRows = rows
        .split("\n")
        .map((line) => line.split("\t").map((value) => value.trim()))
        .filter((row) => row.some(Boolean));

      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          subtitle: subtitle.trim() || undefined,
          company: company.trim() || undefined,
          reference: reference.trim() || undefined,
          date: date.trim() || undefined,
          format,
          theme,
          tableOfContents,
          charts: charts
            .filter((chart) => chart.values.trim())
            .map((chart) => ({
              title: chart.title.trim() || undefined,
              type: chart.type,
              labels: chart.labels
                .split(",")
                .map((label) => label.trim())
                .filter(Boolean),
              values: chart.values
                .split(",")
                .map((value) => Number(value.trim()))
                .filter((value) => Number.isFinite(value)),
            }))
            .filter((chart) => chart.values.length > 0),
          sections: sections
            .filter((section) => section.heading.trim() || section.body.trim() || section.bullets.trim())
            .map((section) => ({
              heading: section.heading.trim() || undefined,
              body: section.body.trim() || undefined,
              bullets: section.bullets
                .split("\n")
                .map((line) => line.replace(/^[-•*]\s*/, "").trim())
                .filter(Boolean),
            })),
          table:
            tableHeaders.length > 0 && tableRows.length > 0
              ? { headers: tableHeaders, rows: tableRows }
              : undefined,
        }),
      });

      const data = (await res.json()) as GenerateResponse;
      if (!data.ok || !data.files?.[0]) {
        setError(data.error ?? "Generation failed.");
        return;
      }

      setWarnings(data.warnings ?? []);
      setResult(data.files[0]);
      const entry = {
        name: data.files[0].name,
        tool: "generateDocument",
        toolLabel: "Generate Document",
        size: Math.floor((data.files[0].data.length * 3) / 4),
        pages: null,
        status: "completed" as const,
      };
      if (session?.user) {
        void fetch("/api/documents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...entry, note: null }),
        });
      } else {
        addEntry(entry);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Generation failed.");
    } finally {
      setBusy(false);
    }
  }

  function download() {
    if (!result) return;
    const binary = atob(result.data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([bytes], { type: result.mime }));
    const link = document.createElement("a");
    link.href = url;
    link.download = result.name;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6 rounded-xl border bg-card p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="gen-title">Title</Label>
            <Input
              id="gen-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Quarterly Operations Report"
              className="mt-1"
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="gen-subtitle">Subtitle</Label>
            <Input
              id="gen-subtitle"
              value={subtitle}
              onChange={(event) => setSubtitle(event.target.value)}
              placeholder="Prepared for the Board of Directors"
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="gen-company">Company</Label>
            <Input
              id="gen-company"
              value={company}
              onChange={(event) => setCompany(event.target.value)}
              placeholder="Acme Ltd"
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="gen-reference">Reference</Label>
            <Input
              id="gen-reference"
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              placeholder="DOC-2026-014"
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="gen-date">Date</Label>
            <Input
              id="gen-date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              placeholder="20 December 2026"
              className="mt-1"
            />
          </div>
          <div>
            <Label>Output format</Label>
            <Select value={format} onValueChange={setFormat}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FORMATS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Theme</Label>
            <Select value={theme} onValueChange={setTheme}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {THEMES.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2 pt-6">
            <Checkbox
              id="gen-toc"
              checked={tableOfContents}
              onCheckedChange={(checked) => setTableOfContents(checked === true)}
            />
            <Label htmlFor="gen-toc" className="font-normal">
              Include table of contents
            </Label>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Sections</h3>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setSections((current) => [...current, { heading: "", body: "", bullets: "" }])}
            >
              <Plus className="me-1 h-3.5 w-3.5" /> Add section
            </Button>
          </div>
          {sections.map((section, index) => (
            <div key={index} className="space-y-2 rounded-lg border p-3">
              <div className="flex items-center gap-2">
                <Input
                  value={section.heading}
                  onChange={(event) => updateSection(index, { heading: event.target.value })}
                  placeholder="Section heading"
                  aria-label={`Section ${index + 1} heading`}
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => removeSection(index)}
                  aria-label="Remove section"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <Textarea
                value={section.body}
                onChange={(event) => updateSection(index, { body: event.target.value })}
                placeholder="Body text"
                rows={4}
                aria-label={`Section ${index + 1} body`}
              />
              <Textarea
                value={section.bullets}
                onChange={(event) => updateSection(index, { bullets: event.target.value })}
                placeholder={"One bullet per line\nSecond bullet"}
                rows={3}
                aria-label={`Section ${index + 1} bullets`}
              />
            </div>
          ))}
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold">Optional table</h3>
          <div>
            <Label htmlFor="gen-headers">Column headers (tab separated)</Label>
            <Input
              id="gen-headers"
              value={headers}
              onChange={(event) => setHeaders(event.target.value)}
              placeholder="Item\tCost\tOwner"
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="gen-rows">Rows (one per line, tab separated)</Label>
            <Textarea
              id="gen-rows"
              value={rows}
              onChange={(event) => setRows(event.target.value)}
              placeholder={"Licensing\t12,000\tLegal\nHosting\t3,400\tEngineering"}
              rows={4}
              className="mt-1"
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Charts</h3>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setCharts((current) => [...current, { title: "", type: "bar", labels: "", values: "" }])}
            >
              <Plus className="me-1 h-3.5 w-3.5" /> Add chart
            </Button>
          </div>
          {charts.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Optional. Word and PDF charts are drawn as images; PowerPoint uses native charts.
            </p>
          ) : null}
          {charts.map((chart, index) => (
            <div key={index} className="space-y-2 rounded-lg border p-3">
              <div className="flex items-center gap-2">
                <Input
                  value={chart.title}
                  onChange={(event) => updateChart(index, { title: event.target.value })}
                  placeholder="Chart title"
                  aria-label={`Chart ${index + 1} title`}
                />
                <Select
                  value={chart.type}
                  onValueChange={(value) => updateChart(index, { type: value as ChartDraft["type"] })}
                >
                  <SelectTrigger className="w-32" aria-label={`Chart ${index + 1} type`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CHART_TYPES.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => removeChart(index)}
                  aria-label="Remove chart"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Input
                  value={chart.labels}
                  onChange={(event) => updateChart(index, { labels: event.target.value })}
                  placeholder="Labels: Q1, Q2, Q3"
                  aria-label={`Chart ${index + 1} labels`}
                />
                <Input
                  value={chart.values}
                  onChange={(event) => updateChart(index, { values: event.target.value })}
                  placeholder="Values: 12, 19, 8"
                  aria-label={`Chart ${index + 1} values`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <aside className="h-fit space-y-4 rounded-xl border bg-card p-5 lg:sticky lg:top-24">
        <div>
          <h3 className="text-sm font-semibold">Generate</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            The file is produced in memory on the server and never stored. Generated layouts use a clean default
            template — refine the result in Word, Excel or PowerPoint.
          </p>
        </div>
        <Button onClick={generate} disabled={busy} className="w-full">
          {busy ? <Loader2 className="me-2 h-4 w-4 animate-spin motion-reduce:animate-none" /> : null}
          {busy ? "Generating…" : "Generate document"}
        </Button>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <div aria-live="polite" className="space-y-2">
          {result ? (
            <>
              <p className="text-sm font-medium">{result.name}</p>
              <Button onClick={download} variant="secondary" className="w-full">
                <Download className="me-2 h-4 w-4" /> Download
              </Button>
            </>
          ) : null}
        </div>
        {warnings.map((warning) => (
          <p key={warning} className="text-xs text-muted-foreground">
            {warning}
          </p>
        ))}
      </aside>
    </div>
  );
}
