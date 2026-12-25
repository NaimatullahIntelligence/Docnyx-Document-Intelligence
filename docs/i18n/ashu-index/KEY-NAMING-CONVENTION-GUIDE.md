# Key naming convention guide — DOCNYX — Documents Intelligence (Documents OS)

Rules read from the existing 2504 keys (171 namespaces), so future packs
extend the pattern instead of creating duplicates. No key is renamed here,
and no new copy or claim is introduced. This guide works together with the
canonical mapping decision: Group A 130 safe aliases approved for Chaandni
at integration, Groups B–E 50 context keys stay separate.

## Shape of a key

`namespace.leaf_name` — lower-case, words joined by underscores, exactly
one dot. The namespace is the surface or feature that owns the string
(`workspace`, `converter`, `checkout`, `invoice_detail`); the leaf names
the role the string plays there. A key must be understandable without
opening the dictionary: `workspace.delete_dialog_body` needs no lookup.

## Namespace rules

- One namespace per surface or feature, named after where the user sees
  it, not after the team or the technology. Detail pages take
  `<surface>_detail_page` or `<thing>_detail` as already established.
- A new namespace is justified by a new surface, not by a new pack. If a
  string belongs to an existing surface, it goes in that namespace even
  when written months later.
- Cross-surface namespaces are the exception and stay small:
  `common.*` (21 keys) for truly identical UI words, `term.*` (22) for
  glossary terms, `aria.*` / `aria_labels.*` (48) for standalone
  accessibility labels, `validation.*`, `message.*`, `toast.*`,
  `status.*`, `count.*`, `relative_time.*` for their channels.

## Role suffixes (counts in the current index)

- `_heading` (261) page or section heading; `_title` (22) browser-tab,
  SEO, or document title — never interchange the two.
- `_button` (218) button or button-like action; `_label` (175) form,
  field, or option label; a link that acts as navigation keeps its own
  descriptive leaf, not `_button`.
- `_body` (100) paragraph text; `_intro` opening paragraph; `_line` (161)
  a single standalone sentence; `_note` (19) a note whose content waits
  on a decision (placeholder notes such as `{retention_note}`).
- `_message` (52) toast/status/announcement text in its channel namespace;
  `_question` / `_answer` (13/12) FAQ pairs, always created together.
- `_placeholder` (77) input placeholder text, and also the marker leaf for
  draft topic placeholders; `_empty_heading`, `_empty_line`, `_loading`,
  `_failed` for empty, loading, and failure states.
- State and result leaves say the outcome: `_success`, `_failed`,
  `_saved`, `_deleted`, `_expired`. Dialog leaves say the dialog:
  `_dialog_heading`, `_dialog_body`, `_confirm_button`.

## Aria keys

- `aria_` prefix on the leaf inside the owning namespace
  (`pagination.aria_go_to_page`); 208 such keys. Standalone labels with no
  owning surface go in `aria.*`; the Stage 5R hardcoded-label set lives in
  `aria_labels.*` and keeps that namespace.
- An aria key is a separate key even when its string matches a visible
  label today. That is canonical Groups B–E: aria and context keys stay
  separate, because screen-reader context can diverge from visible text
  without either being wrong.

## Plural and count keys

- Count-sensitive strings come in CLDR sets: `_one`, `_two`, `_few`,
  `_many`, `_other` (13/10/10/10/2 in the index). Create the full set the
  surface needs at once; never add one form alone, and never build the
  noun in code.
- If one Arabic string is count-safe for every number, one key is enough
  and no plural set is created (for example `search.results_count`).

## common.* versus context keys — the duplicate rule

- Before creating a key, search the index for the same English and Arabic
  pair. Three outcomes:
  1. Same string, same role, same surface type: reuse the existing key,
     preferring `common.*`, then `term.*`, then the most general surface
     key. This is the Group A alias pattern; do not create a new key.
  2. Same string, different role (heading vs button, label vs aria,
     toast vs status, SEO title vs visible heading): create a context
     key in the owning namespace. This is Groups B–E; the duplication is
     intentional and recorded, not a mistake to clean up.
  3. Same English, different Arabic (or the reverse) for a role reason
     (بحث button vs البحث label): keep both keys and note the role
     reason, as the terminology audit does. No role reason means unify
     the wording under Lead approval, not create a third variant.
- A string that differs only by a placeholder is a different key only if
  the surrounding sentence differs; identical sentence, identical
  placeholders means outcome 1.

## Placeholder names inside strings

- `{snake_case}`, named for the value, not the formatting: `{document_name}`,
  `{invoice_number}`, `{count}`, `{date}`. The same value keeps the same
  placeholder name in every key and both languages.
- Decision notes are placeholders too (`{retention_note}`, `{policy_note}`,
  `{theme_note}`) and mark the key placeholder or draft until the decision
  lands. A placeholder never hides a claim: if filling it would promise
  something unconfirmed, the key stays held.

## Status and lifecycle

- New keys enter as final, placeholder, or draft by the status discipline
  in the copy style guide, and the status is recorded in the index at
  creation. Renaming a shipped key is a breaking change: it needs a Lead
  decision, a changelog entry, and both language files changed together.
  Retiring a key (a surface marked never) is recorded the same way.
- Counts today, unchanged by this guide: merge v8 879, pricing hold 18,
  placeholder 267, draft 1340, master index 2504.
