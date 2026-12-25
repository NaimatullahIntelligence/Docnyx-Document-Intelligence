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
