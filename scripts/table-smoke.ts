import { acceptTableRepair } from "../src/lib/ai/table-repair";
import { extractPdf, type ExtractedPage } from "../src/lib/pdf/extract";
import { detectTables } from "../src/lib/pdf/tables";
import { createLetterheadPdf } from "./fixtures/letterhead";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

type CellSpec = { x: number; text: string };

function makePage(rows: { y: number; cells: CellSpec[] }[]): ExtractedPage {
  const fontSize = 10;
  const lines = rows.map((row) => {
    const items = row.cells.map((cell) => ({
      text: cell.text,
      x: cell.x,
      y: row.y,
      width: cell.text.length * 5,
      height: fontSize,
      fontSize,
    }));
    const width = Math.max(...items.map((item) => item.x + item.width)) - Math.min(...items.map((item) => item.x));
    return {
      text: row.cells.map((cell) => cell.text).join(" "),
      x: Math.min(...items.map((item) => item.x)),
      y: row.y,
      width,
      fontSize,
      items,
      runs: [],
      underline: false,
      rtl: false,
    };
  });
  return {
    number: 1,
    width: 595,
    height: 842,
    text: lines.map((line) => line.text).join("\n"),
    lines,
    rotation: 0,
  };
}

function checkConfidence(): void {
  const aligned = makePage([
    { y: 420, cells: [{ x: 54, text: "Year" }, { x: 200, text: "Amount" }] },
    { y: 400, cells: [{ x: 54, text: "2024" }, { x: 200, text: "1200" }] },
    { y: 380, cells: [{ x: 54, text: "2025" }, { x: 200, text: "1800" }] },
    { y: 360, cells: [{ x: 54, text: "2026" }, { x: 200, text: "2200" }] },
  ]);
  const drifted = makePage([
    { y: 420, cells: [{ x: 54, text: "Year" }, { x: 200, text: "Amount" }] },
    { y: 400, cells: [{ x: 54, text: "2024" }, { x: 210, text: "1200" }] },
    { y: 380, cells: [{ x: 54, text: "2025" }, { x: 199, text: "1800" }] },
    { y: 360, cells: [{ x: 54, text: "2026" }, { x: 211, text: "2200" }] },
  ]);

  const [steady] = detectTables([aligned]);
  const [loose] = detectTables([drifted]);
  assert(steady, "aligned rows form a table");
  assert(loose, "drifting rows still form a table inside the 12pt tolerance");
  assert(steady.method === "alignment", "unruled table is found by column alignment");
  assert(steady.signals?.alignment === 1, "perfectly aligned columns score 1");
  assert((steady.signals?.continuity ?? 0) === 1, "even row pitch scores 1");
  assert(steady.confidence > loose.confidence, `alignment must lift confidence (${steady.confidence} > ${loose.confidence})`);
  assert(typeof steady.signals?.width === "number", "width signal is reported");
  console.log(
    `confidence: aligned ${steady.confidence}, drifted ${loose.confidence}, signals reported`,
  );
}

async function checkRuledFixture(): Promise<void> {
  const pdf = await extractPdf(await createLetterheadPdf());
  const tables = detectTables(pdf.pages);
  assert(tables.length > 0, "letterhead fixture has a detectable table");
  const table = tables[0];
  assert(table.bordered, "fixture table is detected as ruled");
  assert(table.method === "rules", "ruled table is attributed to ruling lines");
  assert(table.confidence >= 0.9, `ruled, aligned table has high confidence (got ${table.confidence})`);
  assert(table.signals && table.signals.rows >= 3, "signals include the row count");
  console.log(`confidence: ruled fixture scores ${table.confidence} via ${table.method}`);
}

function checkRepairGuard(): void {
  const original = [
    ["John", "Doe"],
    ["Total", "42"],
  ];
  assert(
    acceptTableRepair(original, [
      ["John Doe", ""],
      ["Total", "42"],
    ]),
    "re-balancing the same words is accepted",
  );
  assert(
    acceptTableRepair(original, [
      ["Doe John", ""],
      ["Total", "42"],
    ]),
    "reordering the same words is accepted",
  );
  assert(
    !acceptTableRepair(original, [
      ["John", ""],
      ["Total", "42"],
    ]),
    "dropping a source word is rejected",
  );
  assert(
    !acceptTableRepair(original, [
      ["John", "Doe"],
      ["Total", "43"],
    ]),
    "changing a number is rejected",
  );
  assert(
    !acceptTableRepair(original, [
      ["John", "Doe", "Acme"],
      ["Total", "42", ""],
    ]),
    "adding a column is rejected",
  );
  console.log("repair guard: re-balancing allowed, invention and deletion rejected");
}

checkConfidence();
await checkRuledFixture();
checkRepairGuard();
console.log("\ntable confidence smoke passed");
