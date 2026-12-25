import { extractPdf, type ExtractedPdf } from "@/lib/pdf/extract";
import { detectTables, tablesToMatrix } from "@/lib/pdf/tables";
import { extractEntities, classifyDocument } from "@/lib/ai/intelligence";
import { extractLabelledFields } from "@/lib/ai/fields";
import { tokenize } from "@/lib/ai/retrieval";
import { diffDocuments, compareKeyValues } from "@/lib/ai/compare";
import { aiConfigured, chatCompletion, chatJson } from "@/lib/ai/provider";
import { repairTablesWithAi } from "@/lib/ai/table-repair";
import { buildLayoutTranslatedPdf, translateLinesWithAi, TranslatePdfError } from "@/lib/pdf/translate";
import { base64, decodeFiles, jsonResponse, type IncomingFile, UploadError, clientInputError } from "@/lib/server/files";
import { consumeAiBudget, enforceRateLimit, processingRule } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 120;

type IntelligenceRequest = {
  op: string;
  files?: IncomingFile[];
  options?: Record<string, unknown>;
};

const MAX_CONTEXT_CHARS = 24000;

function str(options: Record<string, unknown> | undefined, key: string, fallback = ""): string {
  const value = options?.[key];
  return typeof value === "string" ? value : fallback;
}

async function loadDocument(file: { data: Uint8Array; mime: string }): Promise<{ pages: { number: number; text: string }[]; pdf?: ExtractedPdf }> {
  if (file.mime === "application/pdf") {
    const pdf = await extractPdf(file.data);
    return { pages: pdf.pages.map((p) => ({ number: p.number, text: p.text })), pdf };
  }
  if (file.mime.includes("wordprocessingml")) {
    const mammoth = (await import("mammoth")).default;
    const { value } = await mammoth.extractRawText({ buffer: Buffer.from(file.data) });
    const paragraphs = value.split(/\n{1,}/).map((p) => p.trim()).filter(Boolean);
    return { pages: paragraphs.map((text, index) => ({ number: index + 1, text })) };
  }
  const text = Buffer.from(file.data).toString("utf8");
  const chunks = text.split(/\n{2,}/).filter(Boolean);
  return { pages: chunks.map((chunk, index) => ({ number: index + 1, text: chunk })) };
}

function contextOf(pages: { number: number; text: string }[]): string {
  let out = "";
  for (const page of pages) {
    const block = `[page ${page.number}]\n${page.text}`;
    if (out.length + block.length > MAX_CONTEXT_CHARS) break;
    out += `${block}\n\n`;
  }
  return out;
}

export async function POST(request: Request) {
  const started = Date.now();

  const limited = enforceRateLimit(request, processingRule("intelligence"));
  if (limited) return limited;

  let body: IntelligenceRequest;
  try {
    body = (await request.json()) as IntelligenceRequest;
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  if (aiConfigured()) {
    const aiLimited = consumeAiBudget();
    if (aiLimited) return aiLimited;
  }

  try {
    const files = decodeFiles(body.files);
    const options = body.options ?? {};
    const warnings: string[] = [];

    if (body.op === "compare") {
      if (files.length !== 2) {
        return jsonResponse({ ok: false, error: "Comparison needs exactly two documents." }, 400);
      }
      const first = await loadDocument(files[0]);
      const second = await loadDocument(files[1]);
      const diff = diffDocuments(first.pages, second.pages);
      const keyValues = compareKeyValues(first.pages, second.pages);
      const changedClauses = keyValues.clauses.filter((clause) => clause.changed);

      return jsonResponse({
        ok: true,
        op: body.op,
        result: {
          diff,
          numbers: keyValues.numbers,
          clauses: changedClauses,
          allClauses: keyValues.clauses,
        },
        ai: { used: false, note: "Comparison is deterministic, so it is reproducible and free." },
        timingMs: Date.now() - started,
      });
    }

    const document = await loadDocument(files[0]);
    const pages = document.pages;
    const hasText = pages.some((p) => p.text.trim().length > 20);

    switch (body.op) {
      case "summarize": {
        const length = str(options, "length", "standard");
        const context = contextOf(pages);
        if (!hasText) {
          return jsonResponse({ ok: false, error: "This document has no text layer. Run OCR on it first." }, 422);
        }
        if (aiConfigured()) {
          const result = await chatCompletion(
            [
              {
                role: "system",
                content:
                  "You summarise documents for a document intelligence platform. Only state facts present in the source. When a detail is not in the document, say so. Cite page numbers in square brackets, e.g. [page 3].",
              },
              {
                role: "user",
                content: `Summarise this document.\n\nLength: ${length}\n\nReturn:\n- Overview (2-3 sentences)\n- Key points (bullets, each with a page citation)\n- Key figures (numbers and amounts, with page citations)\n- Action items or next steps, if any\n\nDocument:\n${context}`,
              },
            ],
            { temperature: 0.2, maxTokens: 1200 },
          );
          if (result.ok) {
            return jsonResponse({
              ok: true,
              op: body.op,
              result: { summary: result.text, mode: "ai", provider: result.provider, model: result.model },
              timingMs: Date.now() - started,
            });
          }
          warnings.push(`AI provider error: ${result.error}`);
        }
        const fallback = fallbackSummary(pages, length);
        return jsonResponse({
          ok: true,
          op: body.op,
          result: { ...fallback, mode: "extractive", provider: "deterministic" },
          warnings: [...warnings, "No AI provider is connected, so this summary is an extractive summary built from the document text."],
          timingMs: Date.now() - started,
        });
      }

      case "extractTables": {
        const pdf = document.pdf;
        if (!pdf) return jsonResponse({ ok: false, error: "Table extraction currently supports PDF files." }, 422);
        let detected = detectTables(pdf.pages);
        const tableWarnings: string[] = [];
        let repairProvider: string | undefined;
        if (aiConfigured() && options.aiRepair !== false && detected.length > 0) {
          const repair = await repairTablesWithAi(detected);
          detected = repair.tables;
          repairProvider = repair.provider;
          if (repair.failed > 0) {
            tableWarnings.push(
              `${repair.failed} table(s) kept the geometry-based result because the AI check could not confirm it.`,
            );
          }
        }
        const tables = detected.map((table) => ({
          page: table.page,
          columns: table.columns,
          confidence: table.confidence,
          method: table.method ?? (table.bordered ? "rules" : "alignment"),
          header: table.header,
          rows: tablesToMatrix(table),
        }));
        const csv = tables
          .map((table, index) => `# Table ${index + 1} (page ${table.page})\n${table.rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(",")).join("\n")}`)
          .join("\n\n");
        if (tables.length === 0) {
          tableWarnings.push("No tables were detected with the layout heuristic. Try PDF to Excel for the full text export.");
        }
        return jsonResponse({
          ok: true,
          op: body.op,
          result: { tables, provider: repairProvider },
          files: [{ name: "docnyx-tables.csv", mime: "text/csv", data: base64(new TextEncoder().encode(csv)) }],
          warnings: tableWarnings,
          timingMs: Date.now() - started,
        });
      }

      case "extractEntities": {
        const entities = extractEntities(pages);
        const grouped = entities.reduce<Record<string, typeof entities>>((acc, entity) => {
          (acc[entity.type] ??= []).push(entity);
          return acc;
        }, {});
        return jsonResponse({
          ok: true,
          op: body.op,
          result: { entities, grouped, counts: Object.fromEntries(Object.entries(grouped).map(([k, v]) => [k, v.length])) },
          timingMs: Date.now() - started,
        });
      }

      case "classify": {
        const rules = classifyDocument(pages);
        if (aiConfigured() && hasText) {
          const ai = await chatJson<{ category: string; confidence: number; reasoning: string }>(
            [
              {
                role: "system",
                content:
                  "You classify documents. Allowed categories: Invoice, Receipt, Purchase order, Contract / Agreement, Bank statement, Financial report, CV / Resume, Academic paper, Research report, Insurance document, Legal document, Medical document, Government form, Technical manual, Business correspondence, Other.",
              },
              {
                role: "user",
                content: `Classify this document. Reply with JSON: {"category":"...","confidence":0-1,"reasoning":"one short sentence"}.\n\n${contextOf(pages)}`,
            },
            ],
            { temperature: 0, maxTokens: 300 },
          );
          if (ai.ok && ai.data?.category) {
            return jsonResponse({
              ok: true,
              op: body.op,
              result: { category: ai.data.category, confidence: ai.data.confidence, reasoning: ai.data.reasoning, rules },
              timingMs: Date.now() - started,
            });
          }
        }
        return jsonResponse({
          ok: true,
          op: body.op,
          result: { ...rules, reasoning: `Keyword evidence matched: ${rules.scores[0]?.hits.join(", ") || "no strong keywords"}` },
          timingMs: Date.now() - started,
        });
      }

      case "extractFields": {
        const schema = str(options, "schema", "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        const fields = schema.length ? schema : ["invoice_number", "invoice_date", "due_date", "total", "currency", "vendor", "customer"];
        const context = contextOf(pages);

        if (aiConfigured() && hasText) {
          const ai = await chatJson<{ fields: Record<string, { value: string; page: number | null; confidence: number }> }>(
            [
              {
                role: "system",
                content:
                  "You extract business fields from documents. Reply with JSON only. For each requested field return {value, page, confidence}. Use null page and empty value when the field is not present. Never invent values.",
              },
              {
                role: "user",
                content: `Extract these fields: ${fields.join(", ")}\n\nDocument:\n${context}`,
            },
            ],
            { temperature: 0, maxTokens: 900 },
          );
          if (ai.ok && ai.data?.fields) {
            return jsonResponse({
              ok: true,
              op: body.op,
              result: { fields: ai.data.fields, mode: "ai" },
              timingMs: Date.now() - started,
            });
          }
        }

        const result = extractLabelledFields(pages, fields);
        return jsonResponse({
          ok: true,
          op: body.op,
          result: { fields: result, mode: "rules" },
          warnings: ["No AI provider is connected, so only pattern-matched fields were filled. Empty fields were not found in the document."],
          timingMs: Date.now() - started,
        });
      }

      case "translate": {
        const target = str(options, "target", "ara");
        const names: Record<string, string> = { ara: "Arabic", eng: "English", fra: "French", spa: "Spanish", deu: "German", zho: "Chinese" };
        if (!aiConfigured()) {
          return jsonResponse(
            { ok: false, error: "Translation needs an AI provider. Set AI_PROVIDER and AI_API_KEY in .env to enable it." },
            422,
          );
        }
        // PDFs are translated line-by-line and redrawn in place so the page
        // layout, images and rules survive the translation.
        if (files[0]?.mime === "application/pdf" && target !== "zho") {
          try {
            const extracted = document.pdf ?? (await extractPdf(files[0].data));
            const lines = extracted.pages.flatMap((page) => page.lines.map((line) => line.text));
            const translated = await translateLinesWithAi(lines, names[target] ?? target);
            const translatable = lines.filter((line) => line.trim().length > 1).length;
            if (translatable > 0 && translated.failed >= translatable) {
              return jsonResponse(
                { ok: false, error: translated.error ?? "The provider did not translate the document." },
                502,
              );
            }
            const map = new Map<string, string>();
            lines.forEach((line, index) => map.set(line, translated.translations[index] ?? line));
            const built = await buildLayoutTranslatedPdf(files[0].data, extracted, map);
            const warnings = translated.failed
              ? [`${translated.failed} line(s) could not be translated and kept their source text.`]
              : undefined;
            return jsonResponse({
              ok: true,
              op: body.op,
              result: {
                translation: translated.translations.join("\n"),
                mode: "layout",
                target: names[target] ?? target,
                provider: translated.provider,
              },
              meta: {
                pages: built.stats.pages,
                translatedLines: built.stats.translated,
                keptLines: built.stats.kept,
                target: names[target] ?? target,
              },
              warnings,
              files: [
                {
                  name: `docnyx-translated-${target}.pdf`,
                  mime: "application/pdf",
                  data: base64(built.pdf),
                },
              ],
              timingMs: Date.now() - started,
            });
          } catch (error) {
            if (error instanceof TranslatePdfError) {
              return jsonResponse({ ok: false, error: error.message }, error.code === "parse_failed" ? 500 : 422);
            }
            throw error;
          }
        }

        const context = contextOf(pages);
        const result = await chatCompletion(
          [
            {
              role: "system",
              content: `You translate documents into ${names[target] ?? target}. Preserve structure: keep headings as headings, keep list order, keep numbers, dates and currencies unchanged. Do not add commentary. If a line cannot be translated, keep it and mark it [untranslated].`,
            },
            { role: "user", content: context },
          ],
          { temperature: 0.1, maxTokens: 4000 },
        );
        if (!result.ok) {
          return jsonResponse({ ok: false, error: result.error }, 502);
        }
        return jsonResponse({
          ok: true,
          op: body.op,
          result: { translation: result.text, target: names[target] ?? target, provider: result.provider },
          files: [{ name: `docnyx-translated-${target}.txt`, mime: "text/plain", data: base64(new TextEncoder().encode(result.text)) }],
          timingMs: Date.now() - started,
        });
      }

      default:
        return jsonResponse({ ok: false, error: `Unknown operation "${body.op}".` }, 400);
    }
  } catch (error) {
    if (error instanceof UploadError) {
      return jsonResponse({ ok: false, error: error.message, timingMs: Date.now() - started }, error.status);
    }
    const client = clientInputError(error);
    if (client) {
      return jsonResponse({ ok: false, error: client.message, timingMs: Date.now() - started }, client.status);
    }
    const message = error instanceof Error ? error.message : "Processing failed.";
    return jsonResponse({ ok: false, error: message, timingMs: Date.now() - started }, 500);
  }
}

function fallbackSummary(pages: { number: number; text: string }[], length: string) {
  const limit = length === "brief" ? 3 : length === "detailed" ? 12 : 7;
  const keyPoints: { text: string; page: number }[] = [];
  const figures: { text: string; page: number }[] = [];

  for (const page of pages) {
    const sentences = page.text.split(/(?<=[.!?؟])\s+|\n/).map((s) => s.trim()).filter((s) => s.length > 30);
    const keywords = tokenize(page.text).filter((t) => t.length > 5);
    for (const sentence of sentences) {
      const tokens = tokenize(sentence);
      const overlap = keywords.length ? tokens.filter((t) => keywords.includes(t)).length / tokens.length : 0;
      const hasNumber = /\d/.test(sentence) && /(?:[A-Z]{3}\s?\d|\$|€|£|\d+%)/.test(sentence);
      if (hasNumber && figures.length < 12) figures.push({ text: sentence, page: page.number });
      else if (overlap > 0.5 && keyPoints.length < limit) keyPoints.push({ text: sentence, page: page.number });
    }
  }

  const overview = pages
    .slice(0, 2)
    .flatMap((p) => p.text.split(/(?<=[.!?؟])\s+/).filter((s) => s.trim().length > 40).slice(0, 2))
    .map((s) => s.trim());

  return {
    overview: overview.join(" "),
    keyPoints,
    figures,
    pageCount: pages.length,
  };
}
