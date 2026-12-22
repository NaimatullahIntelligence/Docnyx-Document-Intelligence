import { createCanvas } from "@napi-rs/canvas";
import { detectPageMarks, summarizeMarks } from "../src/lib/ocr/marks";
import { buildOcrJson } from "../src/lib/ocr/exports";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

type Scene = "marks" | "text" | "blank";

async function renderScene(scene: Scene): Promise<Buffer> {
  const width = 800;
  const height = 1000;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  if (scene === "text" || scene === "marks") {
    ctx.fillStyle = "#111111";
    ctx.font = "16px sans-serif";
    const rows = ["Invoice number 2041", "Total amount due 1,250.00", "Payment terms 30 days"];
    rows.forEach((row, index) => ctx.fillText(row, 60, 90 + index * 24));
    // A printed footer row that must never be mistaken for a signature.
    ["Page", "1", "of", "2"].forEach((word, index) =>
      ctx.fillText(word, 400 + index * 30, 950),
    );
  }

  if (scene === "marks") {
    // A red stamp seal.
    ctx.fillStyle = "#c62828";
    ctx.beginPath();
    ctx.arc(600, 760, 45, 0, Math.PI * 2);
    ctx.fill();

    // A wide, isolated handwritten-looking signature.
    ctx.strokeStyle = "#222222";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(120, 850);
    ctx.lineTo(160, 820);
    ctx.lineTo(200, 860);
    ctx.lineTo(240, 825);
    ctx.lineTo(280, 855);
    ctx.lineTo(320, 830);
    ctx.stroke();
  }

  return Buffer.from(await canvas.encode("png"));
}

async function checkScene(scene: Scene) {
  const buffer = await renderScene(scene);
  return detectPageMarks(buffer, { pageWidth: 800, pageHeight: 1000 });
}

const marked = await checkScene("marks");
const summary = summarizeMarks(marked);
assert(summary.stamps === 1, `exactly one stamp is detected (got ${summary.stamps})`);
assert(summary.signatures === 1, `exactly one signature is detected (got ${summary.signatures})`);
const stamp = marked.find((mark) => mark.kind === "stamp");
assert(stamp, "stamp is present");
assert(stamp.y > 0.6 && stamp.x > 0.55, "stamp box keeps its lower-right position");
assert(stamp.confidence > 0.5, "stamp confidence is meaningful");
const signature = marked.find((mark) => mark.kind === "signature");
assert(signature, "signature is present");
assert(signature.y > 0.6 && signature.width > 0.15, "signature box is wide and low on the page");
console.log(
  `marks: stamp ${(stamp.confidence * 100).toFixed(0)}% and signature ${(signature.confidence * 100).toFixed(0)}% located`,
);

const textOnly = await checkScene("text");
assert(!textOnly.some((mark) => mark.kind === "stamp"), "printed text does not create a stamp");
assert(!textOnly.some((mark) => mark.kind === "signature"), "a printed footer row is not a signature");
console.log("marks: printed text and footer rows are rejected");

const blank = await checkScene("blank");
assert(blank.length === 0, "a blank page has no marks");
console.log("marks: blank page is clean");

const suppressed = await detectPageMarks(await renderScene("marks"), {
  pageWidth: 800,
  pageHeight: 1000,
  words: [{ text: "Signature", bbox: { x0: 110, y0: 810, x1: 330, y1: 870 } }],
});
assert(
  !suppressed.some((mark) => mark.kind === "signature"),
  "a detected word box suppresses the overlapping signature candidate",
);
assert(suppressed.some((mark) => mark.kind === "stamp"), "word filtering leaves the stamp alone");
console.log("marks: recognised word boxes suppress text-like candidates");

const json = JSON.parse(
  buildOcrJson([{ number: 1, text: "Signed and stamped", confidence: 90, marks: marked }]),
) as { pages: { marks: { kind: string }[] }[] };
assert(json.pages[0].marks.length === marked.length, "JSON export carries every detected mark");
assert(
  json.pages[0].marks.some((mark) => mark.kind === "stamp"),
  "JSON export keeps the stamp kind",
);
console.log("marks: JSON export includes normalised mark boxes");

console.log("\nmarks smoke passed");
