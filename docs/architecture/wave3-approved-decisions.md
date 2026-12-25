# Wave 3 approved decisions (owner approval 2026-12-25)

Owner approved the Wave 3 recommendation ("Wave 3 recommendation
approved"). Verified/wired in code:

- **Shortcuts, existing set only:** Ctrl/Cmd+K palette, `?` list,
  `g` then `h`/`t`/`c`, Esc closes dialogs. Typing guard
  (`isTyping`) already present; no new shortcuts added.
- **Theme:** Light + Dark + System in Appearance; provider default
  `system` with `enableSystem`.
- **No region picker:** none exists; region appears only as CV
  template/guide metadata. Date fixed format via `formatDate`:
  EN `25 Dec 2026`, AR `25 ديسمبر 2026` (western digits,
  `ar-u-nu-latn`); time follows the device (no custom time format).
  Privacy page "Last updated" wired to `formatDate`.
- **Text size in-app:** Small/Medium/Large in Appearance using the
  existing dictionary keys (`appearance.textSize*`, EN+AR already
  present); scales root font size 93.75%/100%/112.5%, persists in
  localStorage (`docnyx-text-size`), re-applied on load by
  Providers, reset-to-defaults returns to Medium. Motion follows
  the system (`prefers-reduced-motion` in globals); contrast
  follows the system with no in-app override and no conformance
  claim anywhere.
- **Print A4 default:** `@page { size: A4; margin: 16mm; }`.
  CV PDF export exists; export menu lists only real ready output
  files/formats from the caller, nothing invented.

Browser/visual check of text-size scaling and print output is
not-run; contract smoke locks the wiring. Ashu Wave 1 (10 keys)
and Wave 3 (26 keys) final wording merges on arrival, no silent
overwrite. Wave 2 remains HOLD by owner order.

## Wave 3 exact 26 keys merged (2026-12-25)

Ashu `WAVE3-RELEASE-APPROVED-VALUES.md` exact 26 EN/AR keys merged
into the dictionary, no silent overwrite:

- **9 already exact** in dictionary: `shortcuts.shortcutValue`,
  `shortcuts.ariaShortcutFor`, `appearance.ariaThemeOption`,
  `aria.language_switcher`, `export.downloadAsButton`,
  `export.exportAsButton`, `export.formatWithSize`,
  `export.preparingFormat`, `export.ariaDownloadAs`.
- **3 placeholder values finalized** to the approved wording:
  `appearance.themeNote` (`{theme_note}` → "Choose Light, Dark or
  System." / Arabic), `print.paperSizeOption` (`{paper_size}` →
  `A4`), `cvPreview.downloadButton` ("Download CV ({format})" →
  "Download CV (PDF)" / Arabic).
- **14 new keys** added EN+AR exact: `languageRegion.intro`,
  `regionValue`, `dateFormatValue`, `timeFormatValue`,
  `ariaLanguage`, `ariaRegion`; `nav.ariaLanguageSwitcher`;
  `accessibility.intro`, `textSizeValue`, `motionValue`,
  `contrastValue`, `ariaTextSize`, `ariaMotion`, `ariaContrast`.
  Dictionary 1155 → 1169. Placeholder-only values (`{region}`,
  `{time_format}`, `{text_size}`) added to the i18n smoke
  same-in-both allowlist; `appearance.themeNote` removed from it
  now that it is translated.
- Wired into Appearance: theme note under the theme options and
  accessibility intro under Text size. Remaining keys are
  dictionary-ready for their surfaces; runtime values must be
  bidi-isolated in Arabic per BIDI-AUDIT when rendered.
- Counts: placeholder 267 → 241, merge 879 → 905 (Wave 1 copy not
  yet merged; its 10 keys remain pending Ashu final wording).
