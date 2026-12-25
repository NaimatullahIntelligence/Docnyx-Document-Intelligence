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

console.log(`i18n ok: ${enKeys.length} keys in English and Arabic, core surfaces covered`);
