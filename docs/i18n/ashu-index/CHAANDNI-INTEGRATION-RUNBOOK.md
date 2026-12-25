# DOCNYX — Documents Intelligence (Documents OS)
## Chaandni integration runbook — first day, step by step

Exact name lock above, without a full stop. Counts throughout: merge v8 879, pricing hold 18, placeholder 267, draft 1340, master index 2504. No new claim; billing stays in test mode; nothing published; film paused.

One rule covers every step: **never silently overwrite.** Any mismatch is flagged with the key, the expected value, and the actual value, and waits for Lead. A flag is a good result; a quiet fix is not.

## Step 0 — Before touching the repo (15 minutes)

Read `INTEGRATION-HANDOFF-PACK.md` once, then `integration-bundle/README.md` and `FINAL-SUMMARY.md`.

- **Expected:** you can name the merge set (v8, 879 keys each language), the pricing hold (18), and the superseded files.
- **Flag if:** any file in the handoff pack is missing or unreadable. Flag the filename; do not substitute an older version.

## Step 1 — Verify the merge set before merging

Check `integration-v8/en.v8.json` and `integration-v8/ar.v8.json` as received:

- 879 keys in each; key sets identical.
- No `{placeholder}` in any value.
- No pricing key present (no `pricing.*`, no `nav.pricing`, no `landing.footer_pricing`).
- `product_definition.definition` carries the full locked name; no full stop immediately after the full name anywhere.
- Spot-check the 8 SEO/system titles against `CHANGELOG-V2.md` section C (for example `seo.guides_title` EN "Guides | DOCNYX" / AR "الأدلة | DOCNYX").

- **Expected:** all five checks pass exactly.
- **Flag if:** any count, key, or value differs. Flag key + expected vs actual. Do not repair from `en.json`, the index table, or an older version — the received v8 files are the record.

## Step 2 — Compare against the repo dictionary

Diff the 879 keys against the repo's existing English and Arabic dictionaries before writing anything.

- **Expected:** three lists — keys new to the repo, keys identical in both, keys present in both with different wording.
- **Flag if:** the third list is non-empty. Every differing key goes to Lead with repo wording vs v8 wording in both languages. Merge proceeds only on keys Lead clears; conflicting keys wait. Nothing in the repo is overwritten on your own call.

## Step 3 — Merge v8

Merge the cleared keys from v8 into the repo dictionaries. Placeholder (267), draft (1340), and pricing-hold (18) keys do not enter the repo.

- **Expected:** repo gains exactly the cleared v8 keys; EN and AR stay in parity; no placeholder or pricing string appears anywhere.
- **Flag if:** parity breaks, a placeholder string renders, or a pricing surface becomes reachable. Flag the key and where it surfaced; roll back that key, not the whole merge, unless Lead says otherwise.

## Step 4 — Canonical Group A aliasing

Apply `duplicate-mapping/CANONICAL-MAPPING-FINAL.json`: the 130 Group A alias keys resolve to their canonical keys. Groups B–E (50 context keys) stay separate, exactly as listed.

- **Expected:** every alias renders wording identical to its canonical in both languages; zero wording change anywhere; B–E keys untouched.
- **Flag if:** any alias wording differs from its canonical after aliasing, or a B–E key was merged by the tooling. Flag the key pair; restore the separate key.

## Step 5 — Runtime placeholder wiring

Wire the 156 runtime placeholder keys per `RUNTIME-PLACEHOLDER-WIRING-SPEC.md`: locale formatters (Western digits), bidi isolation (`<bdi>` in HTML, FSI…PDI in plain text) around every inserted value, Arabic plural key selection by CLDR category, missing value hides the element or uses the empty state — a raw `{placeholder}` must never render.

- **Expected:** rendered examples match the spec in both languages, including a Latin filename inside Arabic, an Arabic name inside English, and counts 0, 1, 2, 5, 11, 100.
- **Flag if:** any raw placeholder renders, a number sits on the wrong side of Arabic text, or a plural form is wrong. Flag key + rendered output + the value used.

## Step 6 — QA checklist A–J

Run `integration-bundle/QA-CHECKLIST.md` sections A–J in order: counts/parity, placeholders, pricing hold and test-mode billing, name lock and definition, taglines and SEO titles, terminology, canonical mapping, runtime rendering and bidi, layout and wrapping, accessibility.

- **Expected:** every check passes with its stated expected result; buttons grow or wrap, headings wrap and never truncate with an ellipsis, tab-title truncation is the only acceptable truncation.
- **Flag if:** any check fails. Record section, key, expected vs actual, and a screenshot or rendered string where it helps. Failures go to Lead; wording is not edited in the repo to make a check pass.

## Step 7 — Accessibility pass on real controls

With merged strings live in a test build: keyboard-only walk of landing, auth, upload, converter, CV Builder, workspace, billing (test mode), and support; screen-reader pass in English and Arabic on the same path. Check label-in-name on every control, landmark labels, live-region announcements, and that `guide_article.toc_aria` is as shipped (Lead decision: it stays).

- **Expected:** every control's accessible name contains its visible label; announcements fire once, in the right language.
- **Flag if:** a name mismatches its label or an announcement is missing, doubled, or wrong-language. Flag control + visible label + accessible name.

## Step 8 — Sign-off and what stays out

Sign off with: merge counts as landed, Group A aliasing result, QA A–J result per section, and the open flag list (empty is a fine answer).

Still out after day one, by decision: pricing hold (18) until Wave 5; placeholder keys (267) until their waves answer; draft skeletons (1340) until surfaces are marked ships with real content; the 3 + 56 release-day unifications in `RELEASE-DAY-UNIFICATION-REGISTER.md` until each key releases; OCR wording until OCR is confirmed live. Test-mode lines stay verbatim until the separate leaving-test-mode decision.

- **Expected:** sign-off matches the repo state exactly.
- **Flag if:** anything above is found live. Flag it the same day; do not quietly remove or keep it.
