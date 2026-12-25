# DOCNYX — Documents Intelligence (Documents OS)
## Conflict flag template — repo diff vs merge v8

Exact name lock above, without a full stop. Counts: merge v8 879, pricing hold 18, placeholder 267, draft 1340. No new claim; nothing published; film paused.

Every repo-diff conflict comes to Lead in this one shape. One flag per key. Nothing is overwritten while a flag is open: the key waits, the rest of the merge proceeds on cleared keys only.

## How to fill it

1. Copy the flag block once per conflicting key. Never combine two keys in one flag.
2. Paste values exactly as found, character for character, in both languages. Do not tidy punctuation, spacing, or capitalisation — the difference may be the conflict.
3. If a value is missing on one side, write `— missing —`, not blank.
4. Name the surface where the key renders (page, dialog, toast, aria-label, email, SEO title). If it renders in more than one place, list each.
5. Leave **Lead decision** empty. That space is Lead's, never filled in advance.
6. Send flags in batches with a one-line header: how many flags, how many keys cleared, how many identical.

## Flag block — copy per key

```markdown
### Flag <number> — `<key>`

- **Surface:** <where it renders; list every place>
- **Repo EN:** "<exact repo English value>"
- **v8 EN:** "<exact merge v8 English value>"
- **Repo AR:** "<exact repo Arabic value>"
- **v8 AR:** "<exact merge v8 Arabic value>"
- **Difference:** <one line: wording / punctuation / placeholder / missing / terminology — what actually differs>
- **Also affected:** <canonical aliases or context keys with the same wording, or "none known">
- **Lead decision:** 
```

## Worked example (illustrative values only)

```markdown
### Flag 1 — `example.dashboard_button`

- **Surface:** checkout success dialog, button
- **Repo EN:** "Go to Dashboard"
- **v8 EN:** "Go to dashboard"
- **Repo AR:** "الذهاب إلى لوحة المعلومات"
- **v8 AR:** "الذهاب إلى لوحة التحكم"
- **Difference:** EN capitalisation; AR dashboard term (repo predates the لوحة التحكم unification)
- **Also affected:** `example.dashboard_link` carries the same repo wording
- **Lead decision:** 
```

The example values are illustrative only and decide nothing; real flags always carry the real repo and v8 strings.

## Batch header — copy per batch

```markdown
## Repo-diff batch <number>
- Keys compared: <n> of 879
- New to repo: <n>
- Identical: <n>
- Conflicting (flags below): <n>
- Cleared to merge now: <n>
```

## Rules that never bend

- **No silent overwrite.** A conflicting key is never merged, edited in the repo, or edited in v8 to make the conflict disappear.
- **No partial language merge.** A key merges in English and Arabic together or not at all; parity is never broken to move faster.
- **No substitute source.** Values come from the repo dictionary and the received v8 files only — never from the index table, an older version, or memory.
- **Decision recorded.** When Lead fills the decision space, the outcome (repo wording kept / v8 wording taken / new wording) is recorded with the flag and in that release's changelog, old/new, both languages.
- **Flag closed only by decision.** A flag closes when Lead decides and the repo matches the decision — not when it stops being mentioned.
