/**
 * Date, number and format helpers (Ashu format guide).
 *
 * Western digits in both languages (`ar-u-nu-latn`), platform formatters
 * only, Latin file-size units, CLDR plural categories for counted nouns,
 * and bidi isolation for Latin values inside Arabic sentences. Currency
 * itself is undecided: amounts arrive as {price}/{currency} placeholders
 * and are formatted here once Jan chooses.
 */

import { STRINGS, type Lang } from "./strings";

function localeFor(lang: Lang): string {
  return lang === "ar" ? "ar-u-nu-latn" : "en";
}

export function formatNumber(value: number, lang: Lang): string {
  return new Intl.NumberFormat(localeFor(lang)).format(value);
}

export function formatDate(date: Date, lang: Lang, style: "short" | "full" = "short"): string {
  if (lang === "ar") {
    return new Intl.DateTimeFormat("ar-u-nu-latn", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  }
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: style === "full" ? "long" : "short",
    year: "numeric",
  }).format(date);
}

/** Latin units in both languages, one decimal at most, no trailing .0. */
export function formatFileSize(bytes: number): string {
  const units = ["B", "KB", "MB", "GB"] as const;
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const rounded = Math.round(value * 10) / 10;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return `${text} ${units[unit]}`;
}

export function formatPercent(fraction: number, lang: Lang): string {
  return new Intl.NumberFormat(localeFor(lang), {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(fraction);
}

/** Currency is undecided; format only once a code is supplied. */
export function formatCurrency(
  amountMinor: number,
  currency: string,
  lang: Lang,
): string {
  return new Intl.NumberFormat(localeFor(lang), {
    style: "currency",
    currency,
  }).format(amountMinor / 100);
}

export type PluralCategory = "zero" | "one" | "two" | "few" | "many" | "other";

export function pluralCategory(count: number, lang: Lang): PluralCategory {
  return new Intl.PluralRules(localeFor(lang)).select(count) as PluralCategory;
}

/** CLDR document-count copy: count.documents{Zero,One,Two,Few,Many,Other}. */
export function formatDocumentCount(count: number, lang: Lang): string {
  const category = pluralCategory(count, lang);
  const key = `count.documents${category[0].toUpperCase()}${category.slice(1)}` as
    keyof (typeof STRINGS)["en"];
  const template = STRINGS[lang][key] ?? STRINGS.en[key];
  return template.replace("{count}", formatNumber(count, lang));
}

/** Wrap a Latin-script value in Unicode bidi isolates for Arabic sentences. */
export function bidiIsolate(value: string): string {
  return `\u2066${value}\u2069`;
}
