# Priority 2/3 remaining surfaces — decision brief (Stage 6J)

**DOCNYX — Documents Intelligence (Documents OS)**

Priority 1 surfaces are complete (5W–6G) and duplicate (6I) is
done. What remains from the missing-surfaces gap plan needs
Naimat's decisions before build. Nothing here is built, published
or promised; draft/placeholder copy stays unpublished, no schema
change is made by this brief.

## Priority 2 — small backend or one decision first

### 1. Archive / trash
- Copy exists (`archive.*`, draft). `documents.status` is free
  text, so archiving likely needs no migration.
- **Decisions:** retention period before permanent delete (the
  `{retention_note}` placeholder), whether trash auto-empties,
  and whether archived documents count against plan storage.
- Recommendation: 30-day trash, manual empty only, archived
  documents still count against storage until deleted.

### 2. Undo delete
- Copy exists (`undo.*`). Needs a soft-delete column
  (`deleted_at`) plus restore endpoint — a schema migration,
  generated only until Naimat approves applying it.
- **Decisions:** approve the migration, and the undo window
  (seconds in UI vs days in trash; overlaps archive above).
- Recommendation: build undo together with archive/trash so
  there is one deletion model, not two.

### 3. Feedback
- Copy exists (`feedback.*`). No channel exists yet.
- **Decisions:** where feedback goes — email inbox, a database
  table, or a third-party form (zero budget: email or table).
- Recommendation: database table + email notification later;
  no third-party service.

### 4. Support
- Copy exists (`support.*`). No support surface or address yet.
- **Decisions:** support email address, whether a form is
  wanted, and response-time wording (must not promise what
  cannot be kept).
- Recommendation: support page with email link + FAQ/guides
  links first; form only if volume demands it.

## Priority 3 — draft copy, explicit go-ahead before build

### 5. Share links
- Copy exists (`share.*`, draft, expiry/sharing placeholders).
  Needs a share model (token table), expiry, revocation and
  abuse/privacy rules — the largest of these items.
- **Decisions:** who may share (plan gating?), link expiry
  defaults, password protection, download vs view-only.
- Recommendation: defer until after launch; sharing is a
  growth feature, not a launch blocker.

### 6. Document versions
- Copy exists (`versions.*`, draft). CV versions exist;
  document versions need stored file history and retention.
- **Decisions:** how many versions kept per plan, storage
  accounting, restore semantics.
- Recommendation: defer; duplicate (6I) covers the common
  "keep the old one" need today.

### 7. Data export / import / tags / folders / favorites
- Copy exists (draft sections in the growing index). Each
  needs scope and model decisions; folders/favorites/tags
  likely share one organisation model.
- **Decisions:** export scope/format (JSON/ZIP of previews?),
  import sources, whether organisation is folders, tags, or
  both.
- Recommendation: data export first (trust/compliance value,
  small), organisation model after launch feedback.

### 8. Notifications + data-deletion policy
- Copy exists with policy placeholders (`{deletion_note}` etc.).
- **Decisions:** the actual policy wording — retention,
  deletion timelines, notification channels.
- Recommendation: decide with the archive/trash retention
  above so policy and product agree.

## Suggested order once decisions land

1. Archive/trash + undo (one deletion model, one migration).
2. Feedback table + support page (small, launch-useful).
3. Data export.
4. Share links, versions, organisation — post-launch.

## Locks

Oracle excluded; zero budget/free tiers only; billing test-mode
and inert, no live charges; no production migration or
deployment without explicit go-ahead; draft copy unpublished
until its gate; film paused by order.
