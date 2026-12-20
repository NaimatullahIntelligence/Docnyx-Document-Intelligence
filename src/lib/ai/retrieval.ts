export type Chunk = {
  id: string;
  page: number;
  text: string;
  kind: "text" | "table";
};

export type ScoredChunk = Chunk & { score: number };

const STOP_WORDS = new Set([
  "the", "a", "an", "and", "or", "of", "to", "in", "for", "on", "with", "is", "are", "was", "were",
  "be", "been", "it", "this", "that", "at", "by", "from", "as", "we", "you", "i", "he", "she",
  "they", "them", "his", "her", "their", "our", "your", "not", "no", "do", "does", "did", "has",
  "have", "had", "will", "would", "can", "could", "should", "what", "which", "who", "how", "when",
  "where", "why", "about", "into", "than", "then", "there", "these", "those", "such", "also",
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9\u0600-\u06ff\u0750-\u077f]+/i)
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));
}

/** Split page text into retrievable chunks with page attribution. */
export function buildChunks(
  pages: { number: number; text: string }[],
  options: { maxChars?: number } = {},
): Chunk[] {
  const maxChars = options.maxChars ?? 1200;
  const chunks: Chunk[] = [];

  for (const page of pages) {
    const paragraphs = page.text.split(/\n{2,}|\n/).map((p) => p.trim()).filter(Boolean);
    let buffer = "";
    let index = 0;
    for (const paragraph of paragraphs) {
      if (buffer.length + paragraph.length + 1 > maxChars && buffer) {
        chunks.push({ id: `p${page.number}-c${index++}`, page: page.number, text: buffer, kind: "text" });
        buffer = "";
      }
      buffer += (buffer ? "\n" : "") + paragraph;
    }
    if (buffer) chunks.push({ id: `p${page.number}-c${index++}`, page: page.number, text: buffer, kind: "text" });
  }

  return chunks;
}

/** BM25 keyword retrieval over chunks. Deterministic and free. */
export function retrieve(chunks: Chunk[], query: string, topK = 8): ScoredChunk[] {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0 || chunks.length === 0) return [];

  const k1 = 1.5;
  const b = 0.75;
  const docTokens = chunks.map((chunk) => tokenize(chunk.text));
  const avgLength = docTokens.reduce((acc, t) => acc + t.length, 0) / Math.max(docTokens.length, 1);

  const df = new Map<string, number>();
  for (const tokens of docTokens) {
    for (const token of new Set(tokens)) df.set(token, (df.get(token) ?? 0) + 1);
  }

  const scored = chunks.map((chunk, index) => {
    const tokens = docTokens[index];
    const counts = new Map<string, number>();
    for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);

    let score = 0;
    for (const token of queryTokens) {
      const tf = counts.get(token) ?? 0;
      if (tf === 0) continue;
      const n = df.get(token) ?? 0;
      const idf = Math.log(1 + (chunks.length - n + 0.5) / (n + 0.5));
      const norm = tf * (k1 + 1) / (tf + k1 * (1 - b + b * (tokens.length / Math.max(avgLength, 1))));
      score += idf * norm;
    }
    return { ...chunk, score };
  });

  return scored
    .filter((chunk) => chunk.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

/**
 * Deterministic extractive answer used when no AI provider is connected.
 * It never invents content: it quotes the best matching passages.
 */
export function extractiveAnswer(chunks: Chunk[], question: string): { answer: string; citations: number[] } {
  const hits = retrieve(chunks, question, 4);
  if (hits.length === 0) {
    return {
      answer:
        "I could not find information matching your question in the document. Try different keywords, or connect an AI provider for a full reading of the document.",
      citations: [],
    };
  }

  const sentences = hits.flatMap((chunk) =>
    chunk.text
      .split(/(?<=[.!?؟])\s+|\n/)
      .map((s) => s.trim())
      .filter((s) => s.length > 25),
  );
  const queryTokens = new Set(tokenize(question));
  const ranked = sentences
    .map((sentence) => {
      const tokens = tokenize(sentence);
      const overlap = tokens.filter((t) => queryTokens.has(t)).length;
      return { sentence, overlap, page: hits.find((h) => h.text.includes(sentence))?.page ?? hits[0].page };
    })
    .filter((s) => s.overlap > 0)
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, 5);

  const picked = ranked.length ? ranked : hits.slice(0, 3).map((h) => ({ sentence: h.text, overlap: 0, page: h.page }));
  const citations = [...new Set(picked.map((p) => p.page))].sort((a, b) => a - b);

  return {
    answer:
      "Based on the document text (no AI provider connected, so this is a direct quote of the most relevant passages):\n\n" +
      picked.map((p) => `- ${p.sentence} [page ${p.page}]`).join("\n"),
    citations,
  };
}
