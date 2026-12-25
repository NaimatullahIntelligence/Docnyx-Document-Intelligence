# Library/documents API audit (Stage 7S)

Endpoints: list/create/delete `src/app/api/documents/route.ts`,
detail/rename `src/app/api/documents/[id]/route.ts`,
duplicate `src/app/api/documents/[id]/duplicate/route.ts`
(6I). Every query scoped `eq(documents.userId, user.id)`
(and id where applicable), session required — another
user's document is indistinguishable from missing. Create
stamps userId server-side, never from client body. Empty
library returns empty list (workspace empty state 4M).
Rename PATCH accepts Arabic names (Unicode text, 7N
filename rules apply on export). Authenticated live
round-trips not run (needs deployed DB/session).

Contract smoke (7S): all three route files contain
documents.userId scoping + session check.
