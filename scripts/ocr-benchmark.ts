import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { POST } from "../src/app/api/ocr/route";
import { terminateOcr } from "../src/lib/ocr";
import { aiOcrConfigured } from "../src/lib/ocr/ai";

type Sample = { name: string; ext: string; truth?: string };
type Engine = "local" | "auto" | "vision";
type Row = {
  file: string;
  engine: Engine;
  pages: number;
  confidence: number;
  cer: number | null;
  aiPages: number;
  seconds: number;
};

const ENGINE_LABEL: Record<Engine, string> = {
  local: "Tesseract",
  auto: "Tesseract + auto AI",
  vision: "Forced vision AI",
};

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

function engineOptions(engine: Engine, lang: string, quality: string) {
  if (engine === "local") return { lang, quality, ai: false, aiMode: "off" };
  if (engine === "vision") return { lang, quality, ai: true, aiMode: "force" };
  return { lang, quality, ai: true, aiMode: "auto" };
}

async function runSample(
  sample: Sample,
  dir: string,
  engine: Engine,
  lang: string,
  quality: string,
): Promise<Row | null> {
  const started = Date.now();
  const data = readFileSync(path.join(dir, sample.name)).toString("base64");
  const op = sample.ext === ".pdf" ? "ocrPdf" : "ocrImage";
  const response = await POST(
    new Request("http://local/api/ocr", {
      method: "POST",
      body: JSON.stringify({
        op,
        files: [{ name: sample.name, data }],
        options: engineOptions(engine, lang, quality),
      }),
    }),
  );
  const json = (await response.json()) as {
    ok?: boolean;
    error?: string;
    result?: { averageConfidence?: number; pages?: { text?: string }[]; aiPages?: number };
  };
  if (!json.ok) {
    console.log(`  ${ENGINE_LABEL[engine]}: FAILED — ${json.error ?? "unknown error"}`);
    return null;
  }
  const text = (json.result?.pages ?? []).map((page) => page.text ?? "").join("\n");
  const cer = sample.truth !== undefined ? characterErrorRate(sample.truth, text) : null;
  return {
    file: sample.name,
    engine,
    pages: json.result?.pages?.length ?? 0,
    confidence: json.result?.averageConfidence ?? 0,
    cer,
    aiPages: json.result?.aiPages ?? 0,
    seconds: (Date.now() - started) / 1000,
  };
}

function engineSummary(rows: Row[]) {
  return (["local", "auto", "vision"] as Engine[])
    .map((engine) => {
      const subset = rows.filter((row) => row.engine === engine);
      if (subset.length === 0) return null;
      const scored = subset.filter((row) => row.cer !== null) as (Row & { cer: number })[];
      const meanCer = scored.length
        ? scored.reduce((sum, row) => sum + row.cer, 0) / scored.length
        : null;
      const meanConfidence =
        subset.reduce((sum, row) => sum + row.confidence, 0) / subset.length;
      const seconds = subset.reduce((sum, row) => sum + row.seconds, 0);
      return { engine, files: subset.length, meanCer, meanConfidence, seconds };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
}

async function main() {
  const dir = process.argv[2];
  if (!dir) {
    console.error(
      "Usage: bun run scripts/ocr-benchmark.ts <folder> [--lang auto] [--quality high] [--ai] [--compare] [--json out.json]",
    );
    process.exit(2);
  }
  const lang = argument("--lang", "auto");
  const quality = argument("--quality", "high");
  const compare = process.argv.includes("--compare");
  const aiFlag = process.argv.includes("--ai");
  const jsonPath = argument("--json", "");
  const providerReady = aiOcrConfigured();

  const engines: Engine[] = ["local"];
  if (compare) {
    if (providerReady) engines.push("auto", "vision");
    else console.log("Note: --compare needs an AI provider for the vision engines; running local OCR only.\n");
  } else if (aiFlag) {
    engines.push("auto");
  }

  const samples = collect(dir);
  if (samples.length === 0) {
    console.error(`No PDF, PNG or JPEG files found in ${dir}`);
    process.exit(2);
  }

  console.log(
    `Benchmarking ${samples.length} file(s) from ${dir} (lang=${lang}, quality=${quality}, engines=${engines.join(", ")})\n`,
  );

  const rows: Row[] = [];
  for (const sample of samples) {
    console.log(sample.name);
    for (const engine of engines) {
      const row = await runSample(sample, dir, engine, lang, quality);
      if (row) rows.push(row);
    }
  }

  const width = Math.max(4, ...rows.map((row) => `${row.file} [${ENGINE_LABEL[row.engine]}]`.length));
  console.log(`\n${"file [engine]".padEnd(width)}  pages  conf    CER      AI   time`);
  for (const row of rows) {
    console.log(
      `${`${row.file} [${ENGINE_LABEL[row.engine]}]`.padEnd(width)}  ${String(row.pages).padStart(5)}  ${row.confidence.toFixed(1).padStart(5)}  ${(row.cer === null ? "n/a" : `${(row.cer * 100).toFixed(1)}%`).padStart(6)}  ${String(row.aiPages).padStart(3)}  ${row.seconds.toFixed(1)}s`,
    );
  }

  const summaries = engineSummary(rows);
  if (summaries.length > 0) {
    console.log("\nSummary by engine:");
    for (const summary of summaries) {
      const cer = summary.meanCer === null ? "n/a" : `${(summary.meanCer * 100).toFixed(2)}%`;
      console.log(
        `  ${ENGINE_LABEL[summary.engine].padEnd(22)} files=${String(summary.files).padStart(2)}  mean CER=${cer.padStart(7)}  mean conf=${summary.meanConfidence.toFixed(1).padStart(5)}  total ${summary.seconds.toFixed(1)}s`,
      );
    }
  }
  if (!samples.some((sample) => sample.truth !== undefined)) {
    console.log("\nNo <name>.txt ground-truth files found, so only confidence and timing were measured.");
  }

  if (jsonPath) {
    writeFileSync(
      jsonPath,
      JSON.stringify(
        {
          directory: dir,
          language: lang,
          quality,
          engines,
          generatedAt: new Date().toISOString(),
          rows,
          summaries,
        },
        null,
        2,
      ),
    );
    console.log(`\nWrote ${jsonPath}`);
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
