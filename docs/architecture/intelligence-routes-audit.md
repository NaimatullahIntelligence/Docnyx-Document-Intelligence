# Intelligence routes audit (Stage 7R)

Endpoints that actually exist (`src/app/api/intelligence/route.ts`):
compare, summarize, extractTables, extractEntities,
classify, extractFields, translate. Deterministic local
engines in `src/lib/ai/` (intelligence, fields, compare,
retrieval, table-repair); provider AI only when configured
and inside AI budget, never required, no paid call in
smoke. Extractive/deterministic outputs quote or derive
from input, no invented content. Empty input returns
zero/empty results; corrupt files fail at decode guards
(5D) with API error shape (4U). Arabic input handled by
Unicode-aware tokenize/normalize (7K/7N).

Smoke (os): classify deterministic across repeats, email
entity extracted, empty classify zero scores, diff shows
changed value, Arabic invoice classify returns.
