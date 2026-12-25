# Wave 3 decision brief — DOCNYX — Documents Intelligence (Documents OS)

Draft brief only. No option is chosen here, and no shortcut, theme, region,
accessibility, paper, or format option below is a decision. Each question
states what must be decided, which keys it releases, and the common options,
for Jan to decide.

Scope: Group G product options, 26 placeholder keys. Approved copy locks
stay in force: no pricing or privacy claim, link later, access after
approval with no timeline promise, billing in test mode. Nothing is
published.

---

## Q1. Actual keyboard shortcuts (2 keys)

- Decide: the real key combination for each labelled action (search, save,
  new document, upload, convert, workspace, dashboard, guides, help, close
  dialog), or whether shortcuts ship at all in this release.
- Releases: `shortcuts.shortcut_value` (`{shortcut}`) and
  `shortcuts.aria_shortcut_for` (`{shortcut} for {action}`). The action
  labels themselves are already final; only the combinations are missing.
- Common options: modifier combinations (for example Ctrl/Cmd plus a
  letter) that work the same on Windows and Mac with the modifier name
  swapped; single-key shortcuts active only outside text fields, which the
  existing shortcuts note already allows for; no shortcuts yet, in which
  case the shortcuts help surface stays out rather than listing
  combinations that do not work.
- Note: combinations must not clash with browser or screen-reader keys, and
  every listed combination must actually work before the list ships,
  because the help page is a promise. Arabic layout keyboards also need a
  check, since letter positions differ.

## Q2. Theme and appearance options (2 keys)

- Decide: which themes actually ship, and what the appearance note says.
- Releases: `appearance.theme_note` (`{theme_note}`) and
  `appearance.aria_theme_option` (`{theme} theme`). Light, Dark, and System
  labels already exist as final copy; this decision confirms whether all
  three are real options or the set is smaller.
- Common options: light only at first, with the Dark/System labels held
  back; light and dark; light, dark, and follow-system. The note can say
  where the choice is saved (this device or the account) once that is
  known; until then it must not claim either.
- Note: a theme option shown in settings must visibly work in both
  languages, including Arabic right-to-left layout, or it should not be
  listed.

## Q3. Language, region, and date/time formats (8 keys)

- Decide: which regions are offered, which date and time formats users can
  pick, and what the region note says. Language itself is settled:
  Arabic and English, each named in its own language.
- Releases: `language_region.intro` (`{region_note}`),
  `language_region.region_value` (`{region}`),
  `language_region.date_format_value` (`{date_format}`),
  `language_region.time_format_value` (`{time_format}`),
  `language_region.aria_language`, `language_region.aria_region`, and the
  two language-switcher labels `aria.language_switcher` and
  `nav.aria_language_switcher` (`{language}`, filled with the current
  language at runtime once the switcher behaviour is confirmed).
- Common options: region follows the account or device with no picker;
  a short region list; date format fixed to the format-guide forms
  (25 Dec 2026 / 25 ديسمبر 2026) with no picker; a choice of date orders;
  12-hour or 24-hour time, or following the device.
- Note: whatever is decided must stay consistent with the format guide:
  Western digits in both languages, no ambiguous all-numeric user-facing
  dates, standard Arabic month names. A picker option that produces a
  format the guide forbids should not be offered.

## Q4. Accessibility options (7 keys)

- Decide: which accessibility settings actually ship (text size, motion,
  contrast), what values each offers, and what the intro note says.
- Releases: `accessibility.intro` (`{accessibility_note}`),
  `accessibility.text_size_value`, `accessibility.motion_value`,
  `accessibility.contrast_value`, and the three matching aria labels
  `accessibility.aria_text_size`, `accessibility.aria_motion`,
  `accessibility.aria_contrast`.
- Common options: follow the device/system setting for motion and contrast
  with no in-app picker; in-app choices for some or all three; text size in
  a small number of steps (Small/Medium/Large labels already exist under
  appearance and can be reused if the same steps ship).
- Note: each offered option must genuinely change the interface, and the
  intro note must not claim a standard or conformance level that has not
  been confirmed. Reduced-motion and contrast behaviour also need checking
  in Arabic right-to-left layout, not only English.

## Q5. Print paper sizes and export/download formats (7 keys)

- Decide: which paper sizes print offers, and which formats documents and
  CVs can be downloaded or exported as.
- Releases: `print.paper_size_option` (`{paper_size}`),
  `cv_preview.download_button` (`Download CV ({format})`),
  `export.download_as_button`, `export.export_as_button`,
  `export.format_with_size`, `export.preparing_format`, and
  `export.aria_download_as`.
- Common options: A4 only, or A4 and Letter; CV download as PDF only, or
  PDF plus an editable format; document export limited to formats the
  product already produces, or a wider list. The `{size}` in
  `export.format_with_size` is filled by the app at runtime and needs no
  decision.
- Dependency: the format list here must agree with the Wave 1 Q4 supported
  formats decision, so users are never told a format is accepted in one
  place and missing in another. A format should only be listed once
  downloading it actually works, in both languages.

---

## What answering Wave 3 releases

- All five questions answered: the 26 Group G keys can move to final, and
  settings/help copy stops carrying option placeholders.
- Placeholder total: 267 now; Wave 1 (10), Wave 2 releasable keys (25 of
  30, receipt held for Wave 5), and Wave 3 (26) would bring it to 206.
  Pricing hold (18), draft (1340), and merge set v8 (879) are not changed
  by Wave 3.
- Release checks when answers arrive: every listed shortcut, theme,
  region/format, accessibility option, paper size, and export format
  verified working before its copy goes final; same option set in EN and
  AR; bidi isolation for shortcut combinations, format names, and values
  inside Arabic; format list matched against Wave 1 Q4; then QA sections
  A, B, H, I, and J.
