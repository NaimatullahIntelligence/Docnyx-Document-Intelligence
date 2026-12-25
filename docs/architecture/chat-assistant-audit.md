# Chat assistant audit (Stage 7K)

Flow: `POST /api/chat` rate-limits, requires a question
(400 otherwise), decodes files with upload guards (5D),
extracts PDF (extractPdf), DOCX (mammoth) or text, builds
BM25 chunks with page attribution, retrieves top hits.
No hits: honest "could not find" answer, mode retrieval.
AI provider only when configured and inside AI budget;
otherwise deterministic extractive answer quoting passages
with citations — never invents content. No paid API call
in smoke or by default.

OS → chat bridge (4B): sessionStorage one-shot handoff,
8 MB guard, malformed/foreign payload rejection, Ask in
chat suggestion — covered in os smoke.

Gaps closed in 7K (os smoke, retrieval layer):

- English extractive answer quotes the matching passage
  (4725) with citations.
- Arabic query retrieves the Arabic passage; Arabic
  document answer contains the Arabic passage (tokenizer
  covers Arabic ranges, sentence split handles ؟).
- Empty document returns no hits; no-match question
  returns an answer with zero citations, no invented
  content.

Corrupt files fail at decode/extract with the API error
shape (4U); live HTTP and AI-provider answers not run.
