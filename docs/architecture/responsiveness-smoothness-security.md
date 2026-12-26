# Responsiveness, smoothness, security — audit + plan

Audited at local HEAD `e75be56` (2026-12-26), with the premium design
audit. Order from Naimat: "Responsiveness bhi improve karu.
Smoothness. Aur security bhi."

## Responsiveness — verified in code

- Touch targets: every Button size is 44px tall on mobile
  (`h-11`/`size-11`), shrinking only at `sm:` for pointer devices.
- Fluid type scale + `--gutter`/`--section-space` clamps; layout
  utilities cap width at 80rem with logical padding (RTL-safe).
- Tables: 7 table surfaces, 8 `overflow-x-auto` wrappers.
- Arabic/RTL: logical properties, direction script, Arabic leading.
- **Gap fixed this chunk:** no explicit `viewport` export — added
  device-width + light/dark `themeColor` matching the tokens.
- **Not run (honest):** real-device / browser visual check at
  360/768/1024/1440, Arabic RTL screenshots. Code audit only.

## Smoothness — verified in code

- Motion tokens: 180–240ms, transform/opacity only; **zero**
  `transition-all` in the codebase (no layout-thrash transitions).
- Reduced-motion media query stills animation + smooth scroll.
- `optimizePackageImports: ["lucide-react"]`, React Compiler on,
  fonts `display: swap`, lazy loading on gallery images.
- **Gap fixed this chunk:** no route `loading.tsx` — navigation could
  sit blank; added a quiet skeleton in the page rhythm.
- **Plan:** per-route skeletons for tools/CV/chat, `content-visibility`
  for long guide pages, bundle check after logo/OG assets land,
  Lighthouse on a real deployment (not run — no deploy yet).

## Security — verified, already in place

- Headers enforced in `next.config.ts`: CSP (enforced, unsafe-inline
  retained with documented reason; nonce = dynamic rendering, owner
  decision), HSTS (no preload — owner decision), COOP, Permissions-
  Policy (clipboard-write self only), nosniff, referrer policy,
  DNS-prefetch off. Frame headers are currently in Ideavo preview
  state on master (CSP frame-ancestors *, no X-Frame-Options);
  production must restore X-Frame-Options: SAMEORIGIN and CSP
  frame-ancestors 'self', verified from real response headers.
- Auth: password minimum 10, verification 24h / reset 1h, sessions
  via Better Auth; billing test-mode inert, webhook signature +
  rate-limit smoke-locked.
- Uploads: 25 MB/file, 60 MB total; corrupt input returns clean 422
  with no parser leak; rate limiting on API surfaces.
- **Remaining / decisions:** CSP nonce tightening, HSTS preload,
  COEP/CORP, xlsx library decision (unpatched 0.18.5 — brief ready),
  Protect/Unlock route, production DB choice, real deployment
  verification. None implemented without the decision, per locks.

Locks unchanged: no publish/deploy, Wave 2 HOLD, Wave 4 dropped,
billing test-mode inert, Oracle retry only when Naimat says so.
