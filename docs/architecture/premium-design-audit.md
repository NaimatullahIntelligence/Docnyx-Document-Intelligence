# Premium design audit + redesign plan — DOCNYX

Audited at local HEAD `63dcb22` (2026-12-26). Goal from Naimat:
professional, premium, elite, top-tier, timeless — plus a logo change.
Name lock unchanged: **DOCNYX — Documents Intelligence (Documents OS)**.

## What is already strong (keep)

- Token system in `src/app/globals.css`: fluid type scale with named
  roles, OKLCH colour tokens for light + dark, concentric radii,
  4-step elevation, motion tokens (short, transform/opacity only),
  reduced-motion support, visible focus rings, Arabic optical rhythm
  (`:lang(ar)` tracking/leading), print stylesheet.
- Typography: Inter (Latin) + IBM Plex Sans Arabic + Geist Mono, one
  stack by glyph coverage — right foundation for EN/AR.
- Discipline: only 3 arbitrary text sizes and 7 hardcoded hex colours
  across all components; layout utilities (`container-page`,
  `section-space`, `measure`) exist and are used.
- Dark/light/system theme and RTL direction already work as systems.

## What does not feel premium yet (fix list)

1. **Logo is a placeholder.** A blue rounded tile with the letter "D"
   plus a two-tone wordmark (DOC in foreground, NYX in primary). It
   reads as a template, not a brand. It was duplicated in header and
   footer with different sizes.
2. **Primary colour is generic SaaS blue** (oklch hue 258). Nothing
   owns it; every competitor looks like this. Elite/timeless brands
   use a deeper ink + one restrained accent, mostly monochrome.
3. **No favicon/OG wiring in metadata.** PWA icons exist
   (`public/icons/*`) and the manifest uses them, but root metadata
   declared no `icons`, and there is no Open Graph image — shared
   links render bare.
4. **Leftover scaffold assets** in `public/` (`next.svg`,
   `vercel.svg`, `globe.svg`, `window.svg`, `file.svg`) — unreferenced
   by the app; remove in the logo chunk.
5. **Card language is uniform to a fault:** same border + shadow-xs
   everywhere; premium hierarchy needs one hero surface treatment,
   quieter secondary surfaces, and hairline dividers instead of boxes
   inside boxes.
6. **Display typography underused:** `--text-display` exists; hero
   should carry the brand voice with tighter tracking and more air,
   Arabic display needs its own weight/leading check (visual QA
   pending, as before).

## Done in this chunk

- `src/components/brand.tsx` — single source for mark + wordmark +
  lockup; header and footer now render through it. Logo change =
  replace `BrandMark` artwork + icon files, nothing else.
- Root metadata `icons` wired to the existing PWA icon set
  (192/512 + apple-touch 180).

## Logo integration points (complete list)

| Surface | Where | Size / format needed |
| --- | --- | --- |
| Header lockup | `Brand` in `site-header.tsx` | mark 36px, wordmark 18px |
| Footer lockup | `Brand` in `site-footer.tsx` | mark 32px, wordmark 16px |
| Favicon / browser tab | metadata `icons` (`layout.tsx`) | 192 + 512 PNG (add 32/16 ICO or SVG) |
| Apple touch icon | metadata `icons.apple` | 180x180 PNG |
| PWA / install | `src/app/manifest.ts` | 192, 512, maskable 512 (safe-zone padding) |
| PWA shortcuts | manifest shortcuts | reuse 192 |
| Open Graph / Twitter | metadata (image missing today) | 1200x630 PNG, logo + name lock |
| Auth pages, emails, PDFs | check when logo lands | monochrome mark, print-safe |
| Sample documents | `public/samples/*` | regenerate only if branded |

New logo deliverables to request: SVG master (mark + lockup, light
and dark), monochrome version, maskable-safe version, OG composition.
Clear-space = height of the mark's stem; minimum mark size 16px.

## Premium redesign plan (chunked, each verified)

1. **Brand foundation (this chunk):** Brand component, icon wiring.
2. **Colour decision with the logo:** propose deep ink-navy primary
   with a restrained warm accent used sparingly (links/focus stay
   accessible); re-tune dark theme to match; contrast-check every
   token pair. Needs Naimat's pick once logo colours exist — do not
   recolour blind.
3. **Surface hierarchy:** hero treatment, hairline sections, quieter
   cards, one elevation step per layer.
4. **Typography pass:** display scale in hero/section heads, Arabic
   display rhythm, tabular numerals where data shows.
5. **Component polish:** buttons/inputs/badges states, empty states,
   tool cards, CV builder chrome — same tokens, finer details.
6. **Logo swap chunk:** new artwork into `BrandMark`, regenerate all
   icon sizes + OG image, remove scaffold SVGs, verify manifest,
   favicon, install prompt, print.
7. **Visual QA gate:** browser screenshots EN/AR, light/dark, mobile
   + desktop before calling any chunk premium (not run yet — honest
   limit, needs Naimat's visual verdict too).

Locks unchanged: no publish/deploy, Wave 2 HOLD, Wave 4 dropped,
billing test-mode inert, Oracle retry only when Naimat says so.
