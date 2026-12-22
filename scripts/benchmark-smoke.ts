import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createCanvas } from "@napi-rs/canvas";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const TRUTH = ["HELLO DOCNYX OCR 12345", "Invoice total 987.50 USD"].join("\n");

async function writeFixture(dir: string): Promise<void> {
  const canvas = createCanvas(900, 400);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 900, 400);
  ctx.fillStyle = "#111111";
  ctx.font = "36px sans-serif";
  ctx.fillText("HELLO DOCNYX OCR 12345", 40, 120);
  ctx.fillText("Invoice total 987.50 USD", 40, 200);
  writeFileSync(path.join(dir, "clean.png"), Buffer.from(await canvas.encode("png")));
  writeFileSync(path.join(dir, "clean.txt"), `${TRUTH}\n`);
}

const dir = mkdtempSync(path.join(tmpdir(), "docnyx-bench-"));
try {
  await writeFixture(dir);
  const reportPath = path.join(dir, "report.json");
  const output = execFileSync(
    process.execPath,
    ["run", "scripts/ocr-benchmark.ts", dir, "--json", reportPath],
    { cwd: process.cwd(), encoding: "utf8", timeout: 120_000 },
  );

  assert(output.includes("Summary by engine"), "benchmark prints a per-engine summary");
  const report = JSON.parse(readFileSync(reportPath, "utf8")) as {
    rows: { engine: string; cer: number | null; pages: number }[];
    summaries: { engine: string; meanCer: number | null }[];
  };
  assert(report.rows.length === 1, "local-only run produces one row per sample");
  const row = report.rows[0];
  assert(row.engine === "local", "default engine is Tesseract");
  assert(row.pages === 1, "one page is measured");
  assert(row.cer !== null && row.cer < 0.1, `clean fixture OCRs accurately (CER ${row.cer})`);
  const summary = report.summaries.find((item) => item.engine === "local");
  assert(summary && summary.meanCer !== null && summary.meanCer < 0.1, "summary aggregates CER");
  console.log(
    `benchmark: clean fixture CER ${(Number(row.cer) * 100).toFixed(1)}%, JSON report and summary verified`,
  );
  console.log("\nbenchmark smoke passed");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
