# Documents OS explainer/pipeline wiring (Stage 9B)

DOCNYX — Documents Intelligence (Documents OS). Exact dictionary matches
wired, nothing force-fit, no copy invented:

- OS page header already dictionary-driven (`os.title`, `os.description`).
- Explainer card title "Extract" → `term.extract`.
- Document status "Failed" → `uploadQueue.stateFailed`.

No exact key in the v8 merge set, documented awaiting Ashu copy:
explainer titles/bodies Intake, Classify, Act and all four card bodies;
pipeline step titles Intake, Text extraction, Classification, Extracted
fields, Suggested actions; pipeline body strings (no-text-layer, words/
characters, no-signals, no-fields, choose-one); "Documents", "Analyzing",
"Unknown type", confidence/match labels; OS page "How the pipeline
works" section, FAQ heading/questions, "Browse all tools", eyebrow
"Documents OS", and breadcrumb labels Home/Document workspace (keys
`nav.home`/`nav.os` exist but crumbs take plain strings — wiring needs a
crumb label-key change, recorded here rather than hacked in).
