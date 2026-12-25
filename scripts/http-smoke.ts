/**
 * Local production HTTP verification (repeatable).
 * Start the production server first, e.g.:
 *   DATABASE_URL=postgres://dummy:dummy@localhost:5432/dummy \
 *   BETTER_AUTH_SECRET=local-dummy-secret-0123456789 \
 *   BETTER_AUTH_URL=http://localhost:3103 next start -p 3103
 * Then: DOCNYX_BASE_URL=http://localhost:3103 bun run smoke:http
 * No real secrets; DB-backed checks report not-run when the DB is down.
 */
const base = process.env.DOCNYX_BASE_URL ?? "http://localhost:3103";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "ok" : "FAIL"} - ${name}${detail ? ` (${detail})` : ""}`);
  if (!ok) failures++;
}
async function req(path: string, init?: RequestInit) {
  const res = await fetch(base + path, init);
  const text = await res.text();
  let json: Record<string, unknown> | null = null;
  try { json = JSON.parse(text) as Record<string, unknown>; } catch { /* html */ }
  return { status: res.status, headers: res.headers, json, text };
}

const health = await req("/api/health");
check("health responds (200 db up / 503 db down, honest)", [200, 503].includes(health.status), String(health.status));
if (health.status === 503) console.log("note - DB-backed checks not-run (database down)");

const status = await req("/api/status");
check("status 200 with limits", status.status === 200 && Boolean((status.json?.limits as Record<string, unknown>)?.maxFileBytes));
check("security headers on API response",
  Boolean(status.headers.get("content-security-policy")) &&
  Boolean(status.headers.get("strict-transport-security")) &&
  status.headers.get("x-content-type-options") === "nosniff");

for (const path of ["/api/documents", "/api/api-keys", "/api/workflows", "/api/webhooks"]) {
  const r = await req(path);
  check(`unauthenticated ${path} is 401 {ok:false,error}`, r.status === 401 && r.json?.ok === false && typeof r.json?.error === "string", String(r.status));
}

const notFound = await req("/no-such-route-http-smoke");
check("unknown route 404", notFound.status === 404, String(notFound.status));

const method = await req("/api/status", { method: "DELETE" });
check("method not allowed 405", method.status === 405, String(method.status));

const malformed = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: "{not json" });
check("malformed JSON 400", malformed.status === 400 && malformed.json?.ok === false, String(malformed.status));

const noFile = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "merge-pdf", files: [] }) });
check("no file 400", noFile.status === 400, String(noFile.status));

const big = Buffer.alloc(26 * 1024 * 1024, 0x30).toString("base64");
const oversized = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "merge-pdf", files: [{ name: "big.pdf", data: big }] }) });
check("oversized upload 413 (not 500)", oversized.status === 413, String(oversized.status));

const corruptPdf = Buffer.from("%PDF-1.4 garbage not really a pdf at all").toString("base64");
const corrupt = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "pdfToDocx", files: [{ name: "a.pdf", data: corruptPdf }] }) });
check("corrupt PDF 422 clean message (not 500/leak)", corrupt.status === 422 && !/structure|jszip|central directory/i.test(String(corrupt.json?.error ?? "")), String(corrupt.status));

const corruptDocx = Buffer.from("not zip").toString("base64");
const corrupt2 = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "docxToPdf", files: [{ name: "a.docx", data: corruptDocx }] }) });
check("corrupt DOCX 422 clean message (not 500/leak)", corrupt2.status === 422 && !/jszip|central directory/i.test(String(corrupt2.json?.error ?? "")), String(corrupt2.status));

for (const path of ["/", "/tools", "/os", "/auth/sign-in", "/settings/billing", "/pricing"]) {
  const r = await req(path);
  check(`page ${path} 200`, r.status === 200, String(r.status));
}

// Rate-limit section runs only against a server started for it, so the
// default smoke stays non-flaky:
//   RATE_LIMIT_MAX=10 RATE_LIMIT_WINDOW_SECONDS=5 next start ...
//   DOCNYX_RATE_LIMIT_TEST=1 bun run smoke:http
if (process.env.DOCNYX_RATE_LIMIT_TEST === "1") {
  // /api/batch has its own bucket, unused by the checks above.
  const hit = (xff?: string) => req("/api/batch", {
    method: "POST",
    headers: { "content-type": "application/json", ...(xff ? { "x-forwarded-for": xff } : {}) },
    body: "{bad",
  });
  // Fresh bucket assumption: run this section against a fresh server.
  const limit = Number(process.env.DOCNYX_RATE_LIMIT_MAX ?? "10");
  const statuses: number[] = [];
  for (let i = 0; i < limit + 2; i++) statuses.push((await hit()).status);
  const expected = [...Array(limit).fill(400), 429, 429];
  check(`rate limit: first ${limit} pass, then 429`, JSON.stringify(statuses) === JSON.stringify(expected), statuses.join(","));
  const spoof = await hit("1.2.3.4");
  check("X-Forwarded-For spoof does not bypass (TRUST_PROXY off)", spoof.status === 429, String(spoof.status));
  check("429 has Retry-After + limit headers", Boolean(spoof.headers.get("retry-after")) && spoof.headers.get("x-ratelimit-limit") === String(limit));
  await new Promise((r) => setTimeout(r, 6000));
  const recovered = await hit();
  check("rate limit recovers after window", recovered.status === 400, String(recovered.status));
} else {
  console.log("note - rate-limit section skipped (set DOCNYX_RATE_LIMIT_TEST=1 with RATE_LIMIT_MAX=10 server)");
}

// Converter happy paths over HTTP with the bundled samples: status, mime,
// magic bytes and non-empty output. Representative families only, so the
// smoke stays fast and under the convert rate limit.
{
  const sample = (name: string) => readFileSync(`public/samples/${name}`).toString("base64");
  const convert = (op: string, files: { name: string; data: string }[]) =>
    req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op, files }) });
  const magic = (data: string) => Buffer.from(data, "base64").subarray(0, 4).toString("latin1");
  const letter = { name: "letter.pdf", data: sample("docnyx-sample-letter-bilingual.pdf") };
  const docx = await convert("pdfToDocx", [letter]);
  check("convert pdfToDocx 200 PK output", docx.status === 200 && magic((docx.json?.files as { data: string }[] | undefined)?.[0]?.data ?? "") === "PK\x03\x04", String(docx.status));
  const text = await convert("pdfToText", [letter]);
  check("convert pdfToText 200 non-empty", text.status === 200 && ((text.json?.files as { data: string }[] | undefined)?.[0]?.data?.length ?? 0) > 100, String(text.status));
  const imgPdf = await convert("imagesToPdf", [{ name: "invoice.png", data: sample("docnyx-sample-invoice-ar.png") }]);
  check("convert imagesToPdf 200 %PDF output", imgPdf.status === 200 && magic((imgPdf.json?.files as { data: string }[] | undefined)?.[0]?.data ?? "").startsWith("%PDF"), String(imgPdf.status));
  const merged = await convert("mergePdf", [letter, letter]);
  check("convert mergePdf 200 %PDF output", merged.status === 200 && magic((merged.json?.files as { data: string }[] | undefined)?.[0]?.data ?? "").startsWith("%PDF"), String(merged.status));
  const mergedData = (merged.json?.files as { data: string }[] | undefined)?.[0]?.data ?? "";
  const removed = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "removePages", files: [{ name: "merged.pdf", data: mergedData }], options: { pages: "1" } }) });
  check("convert removePages 200 %PDF output", removed.status === 200 && magic((removed.json?.files as { data: string }[] | undefined)?.[0]?.data ?? "").startsWith("%PDF"), String(removed.status));
  const removeAll = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "removePages", files: [{ name: "merged.pdf", data: mergedData }], options: { pages: "1-2" } }) });
  check("convert removePages all pages rejected 422", removeAll.status === 422, String(removeAll.status));
  const removeBad = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "removePages", files: [{ name: "merged.pdf", data: mergedData }], options: { pages: "99" } }) });
  check("convert removePages invalid page rejected 422", removeBad.status === 422, String(removeBad.status));
  const cropped = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "cropPdf", files: [{ name: "merged.pdf", data: mergedData }], options: { top: 36, right: 36, bottom: 36, left: 36 } }) });
  check("convert cropPdf 200 %PDF output", cropped.status === 200 && magic((cropped.json?.files as { data: string }[] | undefined)?.[0]?.data ?? "").startsWith("%PDF"), String(cropped.status));
  const reordered = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "reorderPages", files: [{ name: "merged.pdf", data: mergedData }], options: { order: "2,1" } }) });
  check("convert reorderPages 200 %PDF output", reordered.status === 200 && magic((reordered.json?.files as { data: string }[] | undefined)?.[0]?.data ?? "").startsWith("%PDF"), String(reordered.status));
  const reorderBad = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "reorderPages", files: [{ name: "merged.pdf", data: mergedData }], options: { order: "1,1" } }) });
  check("convert reorderPages duplicate rejected 422", reorderBad.status === 422, String(reorderBad.status));
  const metadata = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "pdfMetadata", files: [{ name: "merged.pdf", data: mergedData }], options: { title: "Smoke Title", author: "DOCNYX" } }) });
  check("convert pdfMetadata 200 %PDF output", metadata.status === 200 && magic((metadata.json?.files as { data: string }[] | undefined)?.[0]?.data ?? "").startsWith("%PDF"), String(metadata.status));
  const signed = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "signPdf", files: [{ name: "merged.pdf", data: mergedData }], options: { signature: "Smoke Signer" } }) });
  check("convert signPdf 200 %PDF output", signed.status === 200 && magic((signed.json?.files as { data: string }[] | undefined)?.[0]?.data ?? "").startsWith("%PDF"), String(signed.status));
  const resized = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "resizePages", files: [{ name: "merged.pdf", data: mergedData }], options: { size: "letter" } }) });
  check("convert resizePages 200 %PDF output", resized.status === 200 && magic((resized.json?.files as { data: string }[] | undefined)?.[0]?.data ?? "").startsWith("%PDF"), String(resized.status));
  const edited = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "editPdfText", files: [{ name: "letter.pdf", data: letter.data }], options: { find: "alex@example.com", replace: "sara@example.com" } }) });
  check("convert editPdfText 200 %PDF output", edited.status === 200 && magic((edited.json?.files as { data: string }[] | undefined)?.[0]?.data ?? "").startsWith("%PDF"), String(edited.status));
  const editMissing = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "editPdfText", files: [{ name: "letter.pdf", data: letter.data }], options: { find: "zzz-not-present", replace: "x" } }) });
  check("convert editPdfText not-found rejected 422", editMissing.status === 422, String(editMissing.status));
  const repaired = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "repairPdf", files: [{ name: "merged.pdf", data: mergedData }], options: {} }) });
  check("convert repairPdf 200 %PDF output", repaired.status === 200 && magic((repaired.json?.files as { data: string }[] | undefined)?.[0]?.data ?? "").startsWith("%PDF"), String(repaired.status));
  const flattenNoFields = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "flattenPdf", files: [{ name: "merged.pdf", data: mergedData }], options: {} }) });
  check("convert flattenPdf no-fields rejected 422", flattenNoFields.status === 422, String(flattenNoFields.status));
  const redacted = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "redactPdfText", files: [{ name: "letter.pdf", data: letter.data }], options: { find: "alex@example.com" } }) });
  check("convert redactPdfText 200 %PDF output", redacted.status === 200 && magic((redacted.json?.files as { data: string }[] | undefined)?.[0]?.data ?? "").startsWith("%PDF"), String(redacted.status));
  const gray = await req("/api/convert", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "grayscalePdf", files: [{ name: "letter.pdf", data: letter.data }], options: {} }) });
  check("convert grayscalePdf 200 %PDF output", gray.status === 200 && magic((gray.json?.files as { data: string }[] | undefined)?.[0]?.data ?? "").startsWith("%PDF"), String(gray.status));
  const sheet = await req("/api/spreadsheets", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ files: [{ name: "data.csv", data: Buffer.from("name,amount\nAhmad,100\nSara,200\n").toString("base64") }] }),
  });
  check("spreadsheets csv analyze 200 rows", sheet.status === 200 && (sheet.json?.result as { workbooks?: { sheets?: { rowCount?: number }[] }[] } | undefined)?.workbooks?.[0]?.sheets?.[0]?.rowCount === 2, String(sheet.status));
}

// Documents OS + intelligence + generate over HTTP with bundled samples.
{
  const sample = (name: string) => readFileSync(`public/samples/${name}`).toString("base64");
  const letter = { name: "letter.pdf", data: sample("docnyx-sample-letter-bilingual.pdf") };
  const invoice = { name: "invoice-ar.pdf", data: sample("docnyx-sample-invoice-ar.pdf") };
  const post = (path: string, body: unknown) => req(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  type OsDoc = { needsOcr?: boolean; analysis?: { type?: string; fields?: { label: string; value: string }[] } };
  const osLetter = await post("/api/os", { files: [letter] });
  const osDoc = (osLetter.json?.documents as OsDoc[] | undefined)?.[0];
  check("os letter classified with real email field", osLetter.status === 200 && osDoc?.analysis?.type === "letter" && (osDoc?.analysis?.fields ?? []).some((f) => f.value === "alex@example.com"), String(osLetter.status));
  const osInvoice = await post("/api/os", { files: [invoice] });
  const invDoc = (osInvoice.json?.documents as OsDoc[] | undefined)?.[0];
  check("os arabic invoice needsOcr, no invented fields", osInvoice.status === 200 && invDoc?.needsOcr === true && (invDoc?.analysis?.fields ?? []).length === 0, String(osInvoice.status));
  const classify = await post("/api/intelligence", { op: "classify", files: [letter] });
  const category = (classify.json?.result as { category?: string } | undefined)?.category;
  check("intelligence classify returns category", classify.status === 200 && typeof category === "string" && category.length > 0, String(classify.status));
  const gen = await post("/api/generate", { title: "Quarterly Report", format: "pdf", sections: [{ heading: "Summary", body: "Revenue grew this quarter." }] });
  const genData = (gen.json?.files as { data: string }[] | undefined)?.[0]?.data ?? "";
  check("generate studio pdf %PDF output", gen.status === 200 && Buffer.from(genData, "base64").subarray(0, 4).toString("latin1") === "%PDF", String(gen.status));
}

// Billing webhook: default server has billing off (403). The signature
// suite runs only against a test-mode server started for it:
//   BILLING_MODE=test BILLING_WEBHOOK_SECRET=dummy-local-webhook-secret next start ...
//   DOCNYX_BILLING_TEST=1 DOCNYX_BILLING_SECRET=dummy-local-webhook-secret bun run smoke:http
if (process.env.DOCNYX_BILLING_TEST === "1") {
  const secret = process.env.DOCNYX_BILLING_SECRET ?? "dummy-local-webhook-secret";
  const sign = (body: string) => `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
  const post = (body: string, sig?: string) => req("/api/billing/webhook", {
    method: "POST",
    headers: { "content-type": "application/json", ...(sig ? { "x-docnyx-signature": sig } : {}) },
    body,
  });
  const event = JSON.stringify({ id: `evt_http_smoke_${Date.now()}`, type: "checkout.session.completed", data: { userId: "user_http_smoke", planId: "career" } });
  const missing = await post(event);
  check("webhook missing signature 400", missing.status === 400 && missing.json?.code === "invalid_signature", String(missing.status));
  const wrong = await post(event, `sha256=${"0".repeat(64)}`);
  check("webhook wrong signature 400", wrong.status === 400 && wrong.json?.code === "invalid_signature", String(wrong.status));
  const valid = await post(event, sign(event));
  check("webhook valid HMAC test event applied", valid.status === 200 && valid.json?.applied === true, String(valid.status));
  const replay = await post(event, sign(event));
  check("webhook replay is duplicate, not re-applied", replay.status === 200 && replay.json?.duplicate === true && replay.json?.applied === false, String(replay.status));
  const badJson = "{not json";
  const malformed = await post(badJson, sign(badJson));
  check("webhook signed malformed JSON 400", malformed.status === 400 && malformed.json?.code === "invalid_payload", String(malformed.status));
} else {
  const disabled = await req("/api/billing/webhook", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  check("webhook billing disabled 403", disabled.status === 403 && disabled.json?.code === "billing_disabled", String(disabled.status));
}

if (failures) { console.error(`http smoke: ${failures} failure(s)`); process.exit(1); }
console.log("http smoke OK");

export {};
