import Link from "next/link";

/**
 * Single source for the DOCNYX brand lockup.
 *
 * Final logo (King's choice, 2026-12-26): "A Twin Page" — two cream
 * pages on an ink-navy tile with a gold spine line between them.
 * Ink #0E1B2C, gold #C6A15B, cream #FAF7F0. No gradient, two colours
 * plus cream, readable at 16px favicon size and in Arabic RTL.
 * Every surface renders through here; icon files in public/icons and
 * public/og-image.png carry the same artwork.
 */
export function BrandMark({ className = "size-9 text-sm" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-lg bg-[#0E1B2C] shadow-xs ${className}`}
    >
      <svg viewBox="0 0 48 48" className="size-[72%]" fill="none" aria-hidden="true">
        <path
          d="M23 12c-3.2-2.1-7.4-2.8-12-2.2v26.4c4.6-.6 8.8.1 12 2.2V12Z"
          fill="#FAF7F0"
        />
        <path
          d="M25 12c3.2-2.1 7.4-2.8 12-2.2v26.4c-4.6-.6-8.8.1-12 2.2V12Z"
          fill="#FAF7F0"
          opacity="0.82"
        />
        <rect x="23.1" y="10.5" width="1.8" height="29" rx="0.9" fill="#C6A15B" />
      </svg>
    </span>
  );
}

export function BrandWordmark({ className = "text-lg" }: { className?: string }) {
  return (
    <span className={`font-semibold tracking-tight ${className}`}>
      DOC<span className="text-[#C6A15B]">NYX</span>
    </span>
  );
}

export function Brand({
  markClassName,
  wordmarkClassName,
}: {
  markClassName?: string;
  wordmarkClassName?: string;
}) {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2 rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <BrandMark className={markClassName} />
      <BrandWordmark className={wordmarkClassName} />
    </Link>
  );
}
