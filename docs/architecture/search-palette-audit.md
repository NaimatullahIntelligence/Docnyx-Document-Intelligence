# Search/command palette audit (Stage 7T)

`src/components/command-palette.tsx`: Cmd/Ctrl+K toggle,
cmdk keyboard navigation (arrows/enter/escape via ui/command),
dictionary placeholder + empty state (`search.placeholder`,
`search.noResultsBody`, Arabic/English), sources: recent
tools, all 25 catalog tools, CV pages, actions (theme,
RTL toggle, library, pricing). Empty query shows
recents/tools; no match shows empty state.

Honest gaps (documented, not claimed): guides and saved
documents are NOT palette sources yet; tool labels/keywords
are English, Arabic search matches via dictionary UI copy
only. Adding guides/documents sources + Arabic keywords
needs Ashu copy/index reconcile first.

Contract smoke (7T): empty-state + placeholder keys,
Cmd/Ctrl+K, tools source present.

## Update (Stage 8I): guides + saved documents sources

Guides source added via lightweight `guide-index.ts`
(slug/title/Arabic title, contract smoke locks it in sync
with CV_GUIDES; full prose stays out of palette bundle).
Saved documents source: remote `/api/documents` fetched
when palette opens for signed-in user + local library
entries, deduped, capped 30, links to `/library/[id]`.
Group headings on existing dictionary keys
(`nav.guides`, `nav.library`); no Arabic invented —
Arabic guide titles come from the guides' own data.
Remaining gap: tool labels/keywords English.
