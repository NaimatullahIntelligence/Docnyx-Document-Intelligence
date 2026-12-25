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

console.log("contract ok: security headers, webhook error codes, billing locks present");
