import { readFileSync } from "node:fs";

function fail(message: string): never {
  throw new Error(message);
}

// Security headers must stay configured (Stage 4T).
const config = readFileSync(new URL("../next.config.ts", import.meta.url), "utf8");
for (const header of [
  "X-Content-Type-Options",
  "X-Frame-Options",
  "Referrer-Policy",
  "Permissions-Policy",
  "Content-Security-Policy-Report-Only",
]) {
  if (!config.includes(header)) fail(`missing security header: ${header}`);
}

// Billing webhook errors carry machine-readable codes (Stage 4U).
const webhook = readFileSync(
  new URL("../src/app/api/billing/webhook/route.ts", import.meta.url),
  "utf8",
);
for (const code of ["billing_disabled", "invalid_signature", "invalid_payload", "malformed_event"]) {
  if (!webhook.includes(`code: "${code}"`)) fail(`missing webhook error code: ${code}`);
}

// Billing must stay test-mode inert by default (Stage 3 locks).
const entitlements = readFileSync(
  new URL("../src/lib/billing/entitlements.ts", import.meta.url),
  "utf8",
);
if (!entitlements.includes("live")) fail("live-mode guard reference missing");


// Converter matrix (Stage 7D): catalog integrity — every tool slug and
// op unique, every op handled in server operations or its own route.
const { TOOLS } = await import("../src/lib/tools/catalog");
const slugs = new Set(TOOLS.map((tool) => tool.slug));
if (slugs.size !== TOOLS.length) fail("tool slugs must be unique");
const ops = new Set(TOOLS.map((tool) => tool.op));
if (ops.size !== TOOLS.length) fail("tool ops must be unique");
const operations = readFileSync(
  new URL("../src/lib/server/operations.ts", import.meta.url),
  "utf8",
);
const automationOps = [
  "../src/lib/tools/automation-ops.ts",
  "../src/app/api/ocr/route.ts",
  "../src/app/api/intelligence/route.ts",
  "../src/app/api/batch/route.ts",
  "../src/app/api/spreadsheets/route.ts",
  "../src/app/api/generate/route.ts",
  "../src/app/api/cv/route.ts",
]
  .map((path) => {
    try {
      return readFileSync(new URL(path, import.meta.url), "utf8");
    } catch {
      return "";
    }
  })
  .join("\n");
for (const tool of TOOLS) {
  if (!tool.slug || !tool.op) fail("every tool needs slug and op");
  if (!operations.includes(tool.op) && !automationOps.includes(tool.op)) {
    fail(`tool op ${tool.op} (${tool.slug}) has no server handler reference`);
  }
}

console.log("contract ok: security headers, webhook error codes, billing locks, converter catalog integrity present");
