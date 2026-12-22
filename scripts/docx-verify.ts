import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, statSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { extractPdf, openPdf } from "../src/lib/pdf/extract";
import { pdfToDocx } from "../src/lib/pdf/docx";

/**
 * Repeatable per-document verification for PDF → Word.
 *
 * Usage:
 *   bun run verify:docx <file.pdf|dir|glob> [...]
 *
 * For every input it converts the PDF, renders the resulting DOCX with
 * LibreOffice, and reports pages in/out, character coverage, header line
 * counts and footer e-mail occurrences. When LibreOffice is unavailable the
 * page-count and rendered checks are reported as "n/a" rather than guessed.
 */

const ARABIC = /[\u0600-\u06FF]/;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;

function normalise(text: string): string {
  return text.replace(/\s+/g, "");
}

function expand(args: string[]): string[] {
  const files: string[] = [];
  for (const arg of args) {
    const resolved = path.resolve(arg);
    let stats;
    try {
      stats = statSync(resolved);
    } catch {
      console.error(`skip (missing): ${arg}`);
      continue;
    }
    if (stats.isDirectory()) {
      for (const name of readdirSync(resolved)) {
        if (name.toLowerCase().endsWith(".pdf")) files.push(path.join(resolved, name));
      }
    } else {
      files.push(resolved);
    }
  }
  return [...new Set(files)].sort();
}

async function renderToPdf(docx: Uint8Array): Promise<Uint8Array | null> {
  try {
    execFileSync("soffice", ["--version"], { stdio: "ignore", timeout: 20000 });
  } catch {
    return null;
  }
  const dir = mkdtempSync(path.join(tmpdir(), "docnyx-verify-"));
  const docxPath = path.join(dir, "out.docx");
  writeFileSync(docxPath, docx);
  try {
    execFileSync("soffice", ["--headless", "--convert-to", "pdf", "--outdir", dir, docxPath], {
      stdio: "ignore",
      timeout: 180000,
    });
    return new Uint8Array(readFileSync(path.join(dir, "out.pdf")));
  } catch {
    return null;
  }
}

async function pageCount(pdf: Uint8Array): Promise<number> {
  const doc = (await openPdf(pdf)) as unknown as { numPages: number; cleanup?: () => Promise<void> };
  const pages = doc.numPages;
  await doc.cleanup?.();
  return pages;
}

type Header = { arabic: number; latin: number; detail: string[] };

function readHeader(extract: Awaited<ReturnType<typeof extractPdf>>): Header {
  const header: Header = { arabic: 0, latin: 0, detail: [] };
  for (const page of extract.pages) {
    const top = Math.max(...page.lines.map((line) => line.y), 0);
    for (const line of page.lines) {
      const text = line.text.trim();
      if (!text) continue;
      if (line.y < page.height * 0.86 && line.y < top - 40) continue;
      if (ARABIC.test(text)) header.arabic++;
      else header.latin++;
      header.detail.push(`${line.y.toFixed(0)}:${text.slice(0, 34)}`);
    }
  }
  return header;
}

function countEmails(extract: Awaited<ReturnType<typeof extractPdf>>): string[] {
  const found: string[] = [];
  for (const page of extract.pages) {
    for (const line of page.lines) {
      for (const match of line.text.match(EMAIL) ?? []) found.push(match);
    }
  }
  return found;
}

function fit(text: string, width: number): string {
  if (text.length <= width) return text.padEnd(width);
  return `${text.slice(0, width - 1)}…`;
}

async function verify(file: string): Promise<void> {
  const label = path.basename(file);
  const data = new Uint8Array(readFileSync(file));
  const source = await extractPdf(data);
  const sourceChars = normalise(
    source.pages.map((page) => page.lines.map((line) => line.text).join("")).join(""),
  ).length;

  const docx = await pdfToDocx(source, { data });
  const rendered = await renderToPdf(docx);

  if (!rendered) {
    console.log(
      `${fit(label, 40)} in ${String(source.pages.length).padStart(2)}  out n/a  ` +
        `coverage n/a  (LibreOffice unavailable — page count NOT verified)`,
    );
    return;
  }

  const output = await extractPdf(rendered);
  const outputChars = normalise(
    output.pages.map((page) => page.lines.map((line) => line.text).join("")).join(""),
  ).length;
  const coverage = sourceChars ? (outputChars / sourceChars) * 100 : 0;
  const pagesOut = await pageCount(rendered);
  const header = readHeader(output);
  const emails = countEmails(output);
  const pagesIn = source.pages.length;
  const scanned = sourceChars === 0;
  const pagesOk = pagesOut === pagesIn;
  const coverageOk = scanned || coverage >= 99;
  const emailOk = emails.length <= 1;
  const status = pagesOk && coverageOk && emailOk ? "PASS" : "CHECK";

  console.log(
    [
      fit(label, 40),
      `in ${String(pagesIn).padStart(2)}`,
      `out ${String(pagesOut).padStart(2)}`,
      scanned ? "coverage  image" : `coverage ${coverage.toFixed(1).padStart(5)}%`,
      `Hdr Ar/Lat ${header.arabic}/${header.latin}`,
      `emails ${emails.length}`,
      status,
    ].join("  "),
  );
  console.log(`    docx ${docx.length} bytes, rendered pdf ${rendered.length} bytes`);
  console.log(`    header: ${header.detail.join("  |  ")}`);
  console.log(`    footer emails: ${emails.length ? emails.join(", ") : "(none)"}`);
}

const files = expand(process.argv.slice(2));
if (!files.length) {
  console.error("usage: bun run verify:docx <file.pdf|dir|glob> [...]");
  process.exit(1);
}

console.log(
  [
    fit("document", 40),
    " in ",
    "out",
    "   coverage",
    "Hdr Ar/Lat",
    "  emails",
    "status",
  ].join("  "),
);
console.log("-".repeat(100));
for (const file of files) await verify(file);
