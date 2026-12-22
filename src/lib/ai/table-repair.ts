import { chatJson } from "./provider";
import { tablesToMatrix, type DetectedTable } from "@/lib/pdf/tables";

const MAX_TABLES = 4;
const MAX_ROWS = 40;
const MAX_COLUMNS = 16;
const REPAIR_THRESHOLD = 0.9;

function tokens(text: string): string[] {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

function tokenCounts(rows: string[][]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const token of rows.flat().flatMap(tokens)) {
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  return counts;
}

/**
 * A repaired matrix is only trusted when it keeps exactly the same shape and
 * the same multiset of words and numbers. That allows the model to re-balance
 * cells (split a merged cell, join a wrapped one) but makes inventing, deleting
 * or "correcting" source values impossible.
 */
export function acceptTableRepair(original: string[][], candidate: unknown): candidate is string[][] {
  if (!Array.isArray(candidate) || candidate.length !== original.length) return false;
  const columns = original[0]?.length ?? 0;
  for (const row of candidate) {
    if (!Array.isArray(row) || row.length !== columns) return false;
    if (row.some((cell) => typeof cell !== "string")) return false;
  }
  const before = tokenCounts(original);
  const after = tokenCounts(candidate as string[][]);
  if (before.size !== after.size) return false;
  for (const [token, count] of before) {
    if (after.get(token) !== count) return false;
  }
  return true;
}

function replaceText(table: DetectedTable, matrix: string[][]): DetectedTable {
  return {
    ...table,
    rows: table.rows.map((row, rowIndex) => ({
      ...row,
      cells: row.cells.map((cell, columnIndex) => ({
        ...cell,
        text: matrix[rowIndex]?.[columnIndex] ?? cell.text,
      })),
    })),
    method: "ai",
  };
}

export type TableRepairSummary = {
  tables: DetectedTable[];
  repaired: number;
  failed: number;
  provider?: string;
  error?: string;
};

/**
 * Optional model-assisted pass over tables the layout heuristic is least sure
 * about. Repairs are rejected unless they preserve every source token, so a
 * bad or hallucinating response can never change the numbers in a document.
 */
export async function repairTablesWithAi(tables: DetectedTable[]): Promise<TableRepairSummary> {
  const targets = tables
    .map((table, index) => ({ table, index }))
    .filter(
      ({ table }) =>
        table.confidence < REPAIR_THRESHOLD &&
        table.rows.length <= MAX_ROWS &&
        table.columns <= MAX_COLUMNS,
    )
    .slice(0, MAX_TABLES);

  let repaired = 0;
  let failed = 0;
  let provider: string | undefined;
  let error: string | undefined;
  const result = [...tables];

  for (const { table, index } of targets) {
    const matrix = tablesToMatrix(table);
    const response = await chatJson<{ rows?: unknown; confidence?: unknown }>(
      [
        {
          role: "system",
          content:
            "You check a table extracted from a PDF. Fix only clear extraction errors: split a cell that contains two columns, join a cell wrapped across lines, or restore the obvious reading order. " +
            "Use ONLY words, numbers and punctuation already present in the matrix. Never add, infer, translate or delete information. " +
            "Keep the same number of rows and columns. If the matrix is already correct, return it unchanged. " +
            'Return JSON {"rows": [[...]], "confidence": 0-1}.',
        },
        {
          role: "user",
          content: JSON.stringify({ header: table.header ?? [], rows: matrix }),
        },
      ],
      { temperature: 0, maxTokens: 2000 },
    );

    if (!response.ok) {
      failed += 1;
      error ??= response.error;
      continue;
    }
    const candidate = response.data?.rows;
    if (!acceptTableRepair(matrix, candidate)) {
      failed += 1;
      error ??= "The AI table check did not preserve the source values.";
      continue;
    }
    const reported =
      typeof response.data?.confidence === "number" && Number.isFinite(response.data.confidence)
        ? Math.min(1, Math.max(0, response.data.confidence))
        : table.confidence;
    const blended = Math.round(((table.confidence + reported) / 2) * 100) / 100;
    result[index] = { ...replaceText(table, candidate), confidence: blended };
    if (response.provider) provider = response.provider;
    repaired += 1;
  }

  return { tables: result, repaired, failed, provider, error };
}
