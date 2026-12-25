import { extractPdf } from "@/lib/pdf/extract";
import { buildChunks, extractiveAnswer, retrieve } from "@/lib/ai/retrieval";
import { aiConfigured, chatCompletion } from "@/lib/ai/provider";
import { decodeFiles, jsonResponse, type IncomingFile, UploadError, clientInputError } from "@/lib/server/files";
import { aiRule, consumeAiBudget, enforceRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 120;

type ChatRequest = {
  question: string;
  files?: IncomingFile[];
  history?: { role: "user" | "assistant"; content: string }[];
};

export async function POST(request: Request) {
  const started = Date.now();

  const limited = enforceRateLimit(request, aiRule("chat"));
  if (limited) return limited;

  let body: ChatRequest;
  try {
    body = (await request.json()) as ChatRequest;
  } catch {
    return jsonResponse({ ok: false, error: "Invalid request body." }, 400);
  }

  const question = (body.question ?? "").trim();
  if (!question) return jsonResponse({ ok: false, error: "Ask a question about your document." }, 400);

  try {
    const files = decodeFiles(body.files);
    const documents: { name: string; pages: { number: number; text: string }[] }[] = [];

    for (const file of files) {
      if (file.mime === "application/pdf") {
        const pdf = await extractPdf(file.data);
        documents.push({ name: file.name, pages: pdf.pages.map((p) => ({ number: p.number, text: p.text })) });
      } else if (file.mime.includes("wordprocessingml")) {
        const mammoth = (await import("mammoth")).default;
        const { value } = await mammoth.extractRawText({ buffer: Buffer.from(file.data) });
        documents.push({
          name: file.name,
          pages: value.split(/\n{1,}/).map((chunk, index) => ({ number: index + 1, text: chunk })).filter((p) => p.text.trim()),
        });
      } else {
        const text = Buffer.from(file.data).toString("utf8");
        documents.push({
          name: file.name,
          pages: text.split(/\n{2,}/).map((chunk, index) => ({ number: index + 1, text: chunk })).filter((p) => p.text.trim()),
        });
      }
    }

    const chunks = buildChunks(documents.flatMap((doc) => doc.pages.map((p) => ({ number: p.number, text: `${doc.name}\n${p.text}` }))));
    const hits = retrieve(chunks, question, 8);

    if (hits.length === 0) {
      return jsonResponse({
        ok: true,
        result: {
          answer:
            "I could not find any passage in the document that matches that question. The document may not contain this information.",
          citations: [],
          mode: "retrieval",
          usedFiles: documents.map((doc) => doc.name),
        },
        timingMs: Date.now() - started,
      });
    }

    const context = hits
      .map((hit, index) => `[${index + 1}] (${hit.text.split("\n")[0]} — page ${hit.page})\n${hit.text}`)
      .join("\n\n");

    if (aiConfigured()) {
      const aiLimited = consumeAiBudget();
      if (aiLimited) return aiLimited;
      const history = (body.history ?? []).slice(-6);
      const result = await chatCompletion(
        [
          {
            role: "system",
            content:
              "You answer questions about documents using ONLY the provided context. Cite the context markers you use like [1] or [2]. If the answer is not in the context, say explicitly that the information is not present in the document. Never invent facts, figures or page numbers.",
          },
          ...history.map((message) => ({ role: message.role, content: message.content }) as const),
          {
            role: "user",
            content: `Context:\n${context}\n\nQuestion: ${question}\n\nAnswer with citations.`,
          },
        ],
        { temperature: 0.1, maxTokens: 900 },
      );

      if (result.ok) {
        const citations = extractCitations(result.text, hits);
        return jsonResponse({
          ok: true,
          result: {
            answer: result.text,
            citations,
            mode: "ai",
            provider: result.provider,
            model: result.model,
            usedFiles: documents.map((doc) => doc.name),
          },
          timingMs: Date.now() - started,
        });
      }
    }

    const fallback = extractiveAnswer(chunks, question);
    return jsonResponse({
      ok: true,
      result: {
        answer: fallback.answer,
        citations: fallback.citations.map((page) => ({ page, marker: null })),
        mode: "extractive",
        usedFiles: documents.map((doc) => doc.name),
      },
      warnings: ["No AI provider is connected. The answer quotes the most relevant passages directly instead of generating a summary."],
      timingMs: Date.now() - started,
    });
  } catch (error) {
    if (error instanceof UploadError) {
      return jsonResponse({ ok: false, error: error.message, timingMs: Date.now() - started }, error.status);
    }
    const client = clientInputError(error);
    if (client) {
      return jsonResponse({ ok: false, error: client.message, timingMs: Date.now() - started }, client.status);
    }
    const message = error instanceof Error ? error.message : "The assistant could not answer.";
    return jsonResponse({ ok: false, error: message, timingMs: Date.now() - started }, 500);
  }
}

function extractCitations(text: string, hits: { page: number }[]): { marker: number; page: number }[] {
  const markers = [...text.matchAll(/\[(\d{1,2})\]/g)].map((match) => parseInt(match[1], 10));
  const unique = [...new Set(markers)].filter((marker) => marker >= 1 && marker <= hits.length);
  return unique.map((marker) => ({ marker, page: hits[marker - 1].page }));
}
