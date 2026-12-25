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
