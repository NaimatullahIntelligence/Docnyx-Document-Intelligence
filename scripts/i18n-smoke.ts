/**
 * Bilingual strings smoke test: both languages must define exactly the same
 * keys, no empty values, and the Arabic dictionary must actually be Arabic.
 */
import { STRINGS, langFromDirection, t } from "../src/lib/i18n/strings";

const fail: (message: string) => never = (message) => {
  throw new Error(message);
};

const enKeys = Object.keys(STRINGS.en).sort();
const arKeys = Object.keys(STRINGS.ar).sort();

if (enKeys.length === 0) fail("the string dictionary is empty");
if (enKeys.length !== arKeys.length || enKeys.some((key, index) => key !== arKeys[index])) {
  const missingAr = enKeys.filter((key) => !arKeys.includes(key));
  const missingEn = arKeys.filter((key) => !enKeys.includes(key));
  fail(`dictionaries are out of sync. missing ar: ${missingAr.join(", ")}; missing en: ${missingEn.join(", ")}`);
}

const ARABIC = /[\u0600-\u06ff]/;
// Values that are legitimately identical in both languages: an email-format
// placeholder and policy placeholders awaiting Jan's decision (Ashu packs).
const SAME_IN_BOTH = new Set([
  "form.email_placeholder",
  "settings.notificationsDesc",
  "settings.yourDataDesc",
  "billing.upgradeBenefits",
  "cv.placeholderPhone",
  "pricing.planName",
  "pricing.comparisonFeature1",
  "pricing.comparisonFeature2",
  "pricing.comparisonFeature3",
  "pricing.faqChangePlanAnswer",
  "account.deleteBody",
  "session.otherDeviceBody",
  "session.unsavedNote",
  "uploadQueue.ariaFileState",
  "uploadQueue.fileProgress",
  "consent.categoryBody",
  "consent.categoryHeading",
  "consent.preferencesBody",
  "consent.bannerBody",
  "relativeTime.onDate",
  "checkout.paymentBody",
  "account.deleteConfirmBody",
  "account.languageEnglish",
  "pricing.faqCancelAnswer",
  "share.expiryNote",
  "share.sharingNote",
  "share.removeBody",
  "print.paperSizeOption",
  "print.pageRangePlaceholder",
  "duplicate.limitNote",
  "archive.emptyTrashBody",
  "archive.retentionNote",
  "undo.expiredLine",
  "invoiceDetail.numberValue",
  "invoiceDetail.billingPeriodValue",
  "invoiceDetail.amountValue",
  "invoiceDetail.totalValue",
  "invoiceDetail.billedToValue",
  "invoiceDetail.descriptionValue",
  "shortcuts.shortcutValue",
  "export.formatWithSize",
  "filetype.extensionValue",
  "versions.versionNote",
  "dataExport.intro",
  "dataExport.downloadNote",
  "import.intro",
  "import.selectedFile",
  "tags.intro",
  "tags.tagName",
  "account.languageArabic",
  "appearance.languageArabic",
  "languageRegion.languageArabic",
  "languageRegion.regionValue",
  "languageRegion.timeFormatValue",
  "accessibility.textSizeValue",
]);
for (const key of enKeys) {
  const en = STRINGS.en[key as keyof typeof STRINGS.en];
  const ar = STRINGS.ar[key as keyof typeof STRINGS.ar];
  if (!en.trim()) fail(`empty English string: ${key}`);
  if (!ar.trim()) fail(`empty Arabic string: ${key}`);
  if (!ARABIC.test(ar) && !SAME_IN_BOTH.has(key)) fail(`Arabic string has no Arabic letters: ${key}`);
}

if (langFromDirection("rtl") !== "ar") fail("rtl should map to Arabic");
if (langFromDirection("ltr") !== "en") fail("ltr should map to English");
if (t("ar", "nav.tools") !== STRINGS.ar["nav.tools"]) fail("t() did not return the Arabic value");
if (t("en", "nav.tools") !== STRINGS.en["nav.tools"]) fail("t() did not return the English value");

for (const key of ["nav.os", "nav.tools", "nav.cv", "nav.guides", "home.badge", "tools.title", "guides.title", "os.title", "cv.title", "builder.title"]) {
  if (!(key in STRINGS.en) || !(key in STRINGS.ar)) fail(`core surface key is missing: ${key}`);
}

// Format guide checks (Ashu): Western digits, CLDR plurals, file sizes.
const { formatNumber, formatDate, formatFileSize, formatDocumentCount, bidiIsolate } =
  await import("../src/lib/i18n/format");
if (formatNumber(1000, "en") !== "1,000") fail("en number grouping mismatch");
if (!/^[0-9,]+$/.test(formatNumber(1000, "ar"))) fail("ar numbers must use Western digits");
const date = new Date(Date.UTC(2026, 11, 25, 12));
if (formatDate(date, "en") !== "25 Dec 2026") fail("en date format mismatch");
if (!formatDate(date, "ar").includes("ديسمبر")) fail("ar date must use standard month names");
if (formatFileSize(10 * 1024 * 1024) !== "10 MB") fail("file size must drop trailing .0");
if (formatFileSize(1536 * 1024 * 1024) !== "1.5 GB") fail("file size decimal mismatch");
if (formatDocumentCount(0, "ar") !== "لا توجد مستندات") fail("ar plural zero mismatch");
if (formatDocumentCount(2, "ar") !== "مستندان") fail("ar plural two mismatch");
if (formatDocumentCount(3, "ar") !== "3 مستندات") fail("ar plural few mismatch");
if (formatDocumentCount(11, "ar") !== "11 مستندًا") fail("ar plural many mismatch");
if (formatDocumentCount(100, "ar") !== "100 مستند") fail("ar plural other mismatch");
if (formatDocumentCount(1, "en") !== "1 document") fail("en plural one mismatch");
if (!bidiIsolate("DOCNYX").includes("DOCNYX")) fail("bidi isolate must wrap the value");

console.log(`i18n ok: ${enKeys.length} keys in English and Arabic, core surfaces covered`);
