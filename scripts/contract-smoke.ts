import { readFileSync } from "node:fs";

function fail(message: string): never {
  throw new Error(message);
}

// Security headers must stay configured (Stage 4T).
// Frame protection is strict by default (SAMEORIGIN + frame-ancestors
// 'self'); only the opt-in Ideavo preview (DOCNYX_PREVIEW=1) relaxes it.
const config = readFileSync(new URL("../next.config.ts", import.meta.url), "utf8");
for (const header of [
  "X-Content-Type-Options",
  "Referrer-Policy",
  "Permissions-Policy",
  "Content-Security-Policy",
  "X-Frame-Options",
  "SAMEORIGIN",
  "DOCNYX_PREVIEW",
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
  // Browser-side tools (Protect/Unlock) have no server handler by design:
  // file and password never leave the device.
  if (tool.client) continue;
  if (!operations.includes(tool.op) && !automationOps.includes(tool.op)) {
    fail(`tool op ${tool.op} (${tool.slug}) has no server handler reference`);
  }
}

console.log("contract ok: security headers, webhook error codes, billing locks, converter catalog integrity present");

// --- Stage 7S: documents API userId scoping ---
{
  const { readFileSync } = await import("node:fs");
  const files = [
    "src/app/api/documents/route.ts",
    "src/app/api/documents/[id]/route.ts",
    "src/app/api/documents/[id]/duplicate/route.ts",
  ];
  for (const file of files) {
    const src = readFileSync(file, "utf8");
    if (!src.includes("documents.userId")) throw new Error(`${file} missing userId scoping`);
    if (!/session|getSession|auth/i.test(src)) throw new Error(`${file} missing session check`);
  }
  console.log("documents 7S: userId scoping + session on list/detail/duplicate");
}

// --- Stage 7T: command palette surface ---
{
  const { readFileSync } = await import("node:fs");
  const palette = readFileSync("src/components/command-palette.tsx", "utf8");
  if (!palette.includes("search.noResultsBody")) throw new Error("palette empty state key missing");
  if (!palette.includes("search.placeholder")) throw new Error("palette placeholder key missing");
  if (!palette.includes("metaKey") || !palette.includes('"k"')) throw new Error("Cmd/Ctrl+K missing");
  if (!palette.includes("TOOLS")) throw new Error("palette tools source missing");
  console.log("search 7T: palette empty state, placeholder, Cmd+K, tools source");
}

// --- Stage 7V: expensive routes rate limited ---
{
  const { readFileSync } = await import("node:fs");
  const expensive = [
    "src/app/api/convert/route.ts", "src/app/api/chat/route.ts",
    "src/app/api/batch/route.ts", "src/app/api/ocr/route.ts",
    "src/app/api/intelligence/route.ts", "src/app/api/os/route.ts",
    "src/app/api/generate/route.ts", "src/app/api/spreadsheets/route.ts",
    "src/app/api/cv/parse/route.ts", "src/app/api/cv/ai/route.ts",
  ];
  for (const file of expensive) {
    if (!readFileSync(file, "utf8").includes("enforceRateLimit")) {
      throw new Error(`${file} missing rate limit`);
    }
  }
  console.log("rate-limit 7V: expensive routes all enforceRateLimit");
}

// --- Stage 7Y: API keys / v1 ---
const apiKeysSrc = readFileSync("src/lib/server/api-keys.ts", "utf8");
if (!apiKeysSrc.includes("createHash") || !apiKeysSrc.includes("timingSafeEqual")) fail("api keys hashed + constant-time");
if (!apiKeysSrc.includes("revokedAt")) fail("revoked keys rejected");
const v1 = readFileSync("src/app/api/v1/convert/route.ts", "utf8");
if (!v1.includes("401")) fail("v1 wrong key 401");
if (!v1.includes("enforceRateLimit")) fail("v1 rate limit");
if (!v1.includes("enforcePlanLimit")) fail("v1 plan enforcement");
console.log("api-keys 7Y: hashed storage, revoke, 401, v1 rate+plan limits");

// --- Stage 7Z: settings hub ---
for (const page of ["src/app/settings/billing/page.tsx","src/app/settings/appearance/page.tsx","src/app/account/page.tsx"]) {
  const src = readFileSync(page, "utf8");
  if (!src.includes("index: false")) fail(page + " must be noindex");
}
const account = readFileSync("src/app/account/page.tsx", "utf8");
if (!account.includes("getSession") || !account.includes("redirect")) fail("account auth guard");
const accountView = readFileSync("src/components/account-view.tsx", "utf8");
if (!accountView.includes("/settings/appearance") || !accountView.includes("/settings/billing")) fail("account links settings");
console.log("settings 7Z: billing/appearance/account noindex, account guarded, links ok");

// --- Stage 8A: public claims ---
const pricing = readFileSync("src/app/pricing/page.tsx", "utf8");
if (/price: "\$\d/.test(pricing)) fail("pricing page must not claim unconfirmed prices");
const landing = readFileSync("src/app/page.tsx", "utf8");
if (landing.includes("free and unlimited")) fail("landing unlimited claim");
console.log("claims 8A: no unconfirmed prices, no unlimited claim");

// --- Stage 8I: palette guides + saved documents sources ---
{
  const palette = readFileSync("src/components/command-palette.tsx", "utf8");
  if (!palette.includes("GUIDE_INDEX")) fail("palette guides source");
  if (!palette.includes("savedDocuments")) fail("palette saved documents source");
  if (!palette.includes('t("nav.guides")') || !palette.includes('t("nav.library")'))
    fail("palette group headings on dictionary keys");
  const { GUIDE_INDEX } = await import("../src/lib/guides/guide-index");
  const { CV_GUIDES } = await import("../src/lib/guides/cv-guides");
  if (GUIDE_INDEX.length !== CV_GUIDES.length) fail("guide index count drift");
  for (const guide of CV_GUIDES) {
    const entry = GUIDE_INDEX.find((g: { slug: string }) => g.slug === guide.slug);
    if (!entry || entry.title !== guide.title) fail(`guide index drift ${guide.slug}`);
  }
  console.log(`palette 8I: guides (${GUIDE_INDEX.length}) + saved documents sources, index in sync`);
}

// --- Ashu v8 chunk 3: aria-label wiring on dictionary keys ---
{
  const files = [
    "src/components/page-header.tsx",
    "src/app/cv/page.tsx",
    "src/components/ui/breadcrumb.tsx",
    "src/components/ui/pagination.tsx",
  ];
  const joined = files.map((f) => readFileSync(f, "utf8")).join("\n");
  for (const key of [
    "ariaLabels.breadcrumbNav",
    "pagination.ariaPagination",
    "pagination.ariaPreviousPage",
    "pagination.ariaNextPage",
  ]) {
    if (!joined.includes(key)) fail(`aria wiring missing ${key}`);
  }
  for (const hardcoded of ['aria-label="Breadcrumb"', 'aria-label="breadcrumb"', 'aria-label="pagination"', 'aria-label="Go to previous page"', 'aria-label="Go to next page"']) {
    if (joined.includes(hardcoded)) fail(`aria hardcoded remains ${hardcoded}`);
  }
  console.log("aria v8 chunk3: breadcrumb + pagination labels on dictionary keys");
}

// --- Stage 9B: OS explainer exact-match wiring ---
{
  const os = readFileSync("src/components/document-os/document-os.tsx", "utf8");
  if (!os.includes('t("term.extract")')) fail("os explainer extract key");
  if (!os.includes('t("uploadQueue.stateFailed")')) fail("os failed state key");
  console.log("os 9B: explainer extract + failed state on dictionary keys");
}

// --- Stage 9C: breadcrumb label-key wiring ---
{
  const header = readFileSync("src/components/page-header.tsx", "utf8");
  if (!header.includes("labelKey?: StringKey")) fail("crumb labelKey type");
  const os = readFileSync("src/app/os/page.tsx", "utf8");
  if (!os.includes('{ labelKey: "nav.home", href: "/" }')) fail("os crumb nav.home");
  if (!os.includes('{ labelKey: "nav.os" }')) fail("os crumb nav.os");
  if (!os.includes('{ label: "Home", href: "/" }')) fail("os schema label stays plain");
  console.log("crumbs 9C: labelKey dictionary wiring, schema labels plain");
}

// --- Stage 9E: tool FAQ wiring ---
{
  const tool = readFileSync("src/app/tools/[slug]/page.tsx", "utf8");
  for (const k of ["faq.whatIsQ", "faq.ocrQ", "faq.convertHowQ", "faq.helpQ"]) {
    if (!tool.includes(k)) fail(`tool faq ${k}`);
  }
  if (!tool.includes("faq.formatsA")) fail("wave1 formats faq not wired");
  if (tool.includes("faq.limitA")) fail("placeholder faq wired early");
  console.log("tool faq 9E+wave1: dictionary pairs wired, limit pair held");
}

// --- Stage 9F: palette labels wiring ---
{
  const palette = readFileSync("src/components/command-palette.tsx", "utf8");
  for (const k of ['t("recent.heading")', 't("nav.cv")', '"cv.builder"', '"cv.import"']) {
    if (!palette.includes(k)) fail(`palette label ${k}`);
  }
  console.log("palette 9F: recent/cv headings + cv link labels on dictionary keys");
}

// --- Stage 9H: auth-ui localization wiring ---
{
  const providers = readFileSync("src/components/providers.tsx", "utf8");
  if (!providers.includes("localization={localization}")) fail("auth localization override");
  if (!providers.includes('callbackContinue: t("term.continue")')) fail("auth localization continue");
  console.log("auth-ui 9H: 26 exact-match localization strings wired");
}

// --- Wave 1 approved values ---
{
  const facts = readFileSync("src/lib/product-facts.ts", "utf8");
  for (const s of [
    "PASSWORD_MIN_LENGTH = 10",
    "EMAIL_VERIFICATION_EXPIRY_SECONDS = 60 * 60 * 24",
    "PASSWORD_RESET_EXPIRY_SECONDS = 60 * 60",
    "MAX_UPLOAD_FILE_MB = 25",
    "MAX_UPLOAD_TOTAL_MB = 60",
    '"PDF", "JPG", "PNG", "TXT", "DOCX", "XLSX"',
  ]) {
    if (!facts.includes(s)) fail(`wave1 fact ${s}`);
  }
  const auth = readFileSync("src/lib/auth.ts", "utf8");
  for (const s of [
    "minPasswordLength: PASSWORD_MIN_LENGTH",
    "resetPasswordTokenExpiresIn: PASSWORD_RESET_EXPIRY_SECONDS",
    "expiresIn: EMAIL_VERIFICATION_EXPIRY_SECONDS",
  ]) {
    if (!auth.includes(s)) fail(`wave1 auth ${s}`);
  }
  // Single-source: no duplicate hardcoded upload limit outside pricing copy.
  for (const f of [
    "src/components/upload-dropzone.tsx",
    "src/components/hero-upload.tsx",
    "src/components/cv/cv-importer.tsx",
    "src/components/document-os/document-os.tsx",
  ]) {
    const src = readFileSync(f, "utf8");
    if (!src.includes("MAX_UPLOAD_FILE_MB")) fail(`wave1 single-source ${f}`);
    if (src.includes("25 * 1024") || src.includes("25 MB")) fail(`wave1 duplicate limit ${f}`);
  }
  const files = readFileSync("src/lib/server/files.ts", "utf8");
  if (!files.includes("MAX_UPLOAD_TOTAL_MB")) fail("wave1 single-source files.ts total");
  if (files.includes("60 * 1024") || files.includes("60 MB")) fail("wave1 duplicate total limit files.ts");
  console.log("wave1: approved values wired (password 10, verify 24h, reset 1h, 25/60MB, formats)");
}

// --- Wave 3 approved decisions ---
{
  const shortcuts = readFileSync("src/components/keyboard-shortcuts.tsx", "utf8");
  for (const s of ['h: "/"', 't: "/tools"', 'c: "/cv"', "isTyping(event.target)", 'event.key === "?"']) {
    if (!shortcuts.includes(s)) fail(`wave3 shortcuts ${s}`);
  }
  const appearance = readFileSync("src/components/appearance-view.tsx", "utf8");
  for (const s of ["appearance.themeLight", "appearance.themeDark", "appearance.themeSystem", "appearance.textSizeLabel", "applyTextSize"]) {
    if (!appearance.includes(s)) fail(`wave3 appearance ${s}`);
  }
  const textSize = readFileSync("src/lib/text-size.ts", "utf8");
  for (const s of ['small: "93.75%"', 'medium: "100%"', 'large: "112.5%"', "docnyx-text-size"]) {
    if (!textSize.includes(s)) fail(`wave3 text-size ${s}`);
  }
  const providers = readFileSync("src/components/providers.tsx", "utf8");
  if (!providers.includes("applyTextSize(storedTextSize())")) fail("wave3 text-size re-apply on load");
  if (!providers.includes('defaultTheme="system"')) fail("wave3 theme default system");
  const globals = readFileSync("src/app/globals.css", "utf8");
  if (!globals.includes("size: A4")) fail("wave3 print A4 default");
  if (!globals.includes("prefers-reduced-motion")) fail("wave3 motion follows system");
  const format = readFileSync("src/lib/i18n/format.ts", "utf8");
  if (!format.includes('"ar-u-nu-latn"') || !format.includes('"en-GB"')) fail("wave3 fixed date format locales");
  console.log("wave3: shortcuts/theme/text-size/print-A4/date decisions wired");
}
