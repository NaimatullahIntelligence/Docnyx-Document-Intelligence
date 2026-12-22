import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { POST } from "../src/app/api/ocr/route";
import { terminateOcr } from "../src/lib/ocr";

type Sample = { name: string; ext: string; truth?: string };

function argument(name: string, fallback: string): string {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

function normalize(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/** Character error rate via Levenshtein distance on normalised text. */
function characterErrorRate(reference: string, hypothesis: string): number {
  const a = normalize(reference);
  const b = normalize(hypothesis);
  if (a.length === 0) return b.length === 0 ? 0 : 1;
  let previous = new Int32Array(b.length + 1);
  let current = new Int32Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) previous[j] = j;
  for (let i = 1; i <= a.length; i++) {
    current[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
    }
    [previous, current] = [current, previous];
  }
  return previous[b.length] / a.length;
}

function collect(dir: string): Sample[] {
  return readdirSync(dir)
    .filter((entry) => {
      const full = path.join(dir, entry);
      if (statSync(full).isDirectory()) return false;
      return /\.(pdf|png|jpe?g)$/i.test(entry);
    })
    .map((entry) => {
      const ext = path.extname(entry).toLowerCase();
      const stem = path.join(dir, entry.slice(0, -ext.length));
      let truth: string | undefined;
      try {
        truth = readFileSync(`${stem}.txt`, "utf8");
      } catch {
        truth = undefined;
      }
      return { name: entry, ext, truth };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

async function main() {
  const dir = process.argv[2];
  if (!dir) {
    console.error("Usage: bun run scripts/ocr-benchmark.ts <folder> [--lang auto] [--quality high] [--ai]");
    process.exit(2);
  }
  const lang = argument("--lang", "auto");
  const quality = argument("--quality", "high");
  const ai = process.argv.includes("--ai");
  const samples = collect(dir);
  if (samples.length === 0) {
    console.error(`No PDF, PNG or JPEG files found in ${dir}`);
    process.exit(2);
  }

  console.log(`Benchmarking ${samples.length} file(s) from ${dir} (lang=${lang}, quality=${quality}, ai=${ai})\n`);
  const rows: { file: string; pages: number; confidence: number; cer: string; ai: number; seconds: number }[] = [];
  const scored: number[] = [];

  for (const sample of samples) {
    const started = Date.now();
    const data = readFileSync(path.join(dir, sample.name)).toString("base64");
    const op = sample.ext === ".pdf" ? "ocrPdf" : "ocrImage";
    const response = await POST(
      new Request("http://local/api/ocr", {
        method: "POST",
        body: JSON.stringify({
          op,
          files: [{ name: sample.name, data }],
          options: { lang, quality, ai },
        }),
      }),
    );
    const json = (await response.json()) as {
      ok?: boolean;
      error?: string;
      result?: { averageConfidence?: number; pages?: { text?: string }[]; aiPages?: number };
    };
    if (!json.ok) {
      console.log(`${sample.name}: FAILED — ${json.error ?? "unknown error"}`);
      continue;
    }
    const text = (json.result?.pages ?? []).map((page) => page.text ?? "").join("\n");
    let cer = "n/a";
    if (sample.truth !== undefined) {
      const value = characterErrorRate(sample.truth, text);
      scored.push(value);
      cer = `${(value * 100).toFixed(1)}%`;
    }
    rows.push({
      file: sample.name,
      pages: json.result?.pages?.length ?? 0,
      confidence: json.result?.averageConfidence ?? 0,
      cer,
      ai: json.result?.aiPages ?? 0,
      seconds: (Date.now() - started) / 1000,
    });
  }

  const width = Math.max(4, ...rows.map((row) => row.file.length));
  console.log(
    `${"file".padEnd(width)}  pages  conf    CER      AI   time`,
  );
  for (const row of rows) {
    console.log(
      `${row.file.padEnd(width)}  ${String(row.pages).padStart(5)}  ${row.confidence.toFixed(1).padStart(5)}  ${row.cer.padStart(6)}  ${String(row.ai).padStart(3)}  ${row.seconds.toFixed(1)}s`,
    );
  }
  if (scored.length > 0) {
    const mean = scored.reduce((sum, value) => sum + value, 0) / scored.length;
    console.log(`\nMean CER on ${scored.length} labelled sample(s): ${(mean * 100).toFixed(2)}%`);
  } else {
    console.log("\nNo <name>.txt ground-truth files found, so only confidence and timing were measured.");
  }
}

main()
  .then(async () => {
    await terminateOcr();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error("FAILED", error);
    await terminateOcr().catch(() => {});
    process.exit(1);
  });
