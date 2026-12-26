import Link from "next/link";

/**
 * Single source for the DOCNYX brand lockup.
 *
 * Logo change path: replace `BrandMark`'s artwork (and the icon files
 * listed in docs/architecture/premium-design-audit.md) — every surface
 * that shows the logo renders through here, so nothing else changes.
 * The mark is monochrome (currentColor on a primary tile) so a future
 * logo only needs one colour decision, in light and dark alike.
 */
export function BrandMark({ className = "size-9 text-sm" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-lg bg-primary font-bold text-primary-foreground shadow-xs ${className}`}
    >
      D
    </span>
  );
}

export function BrandWordmark({ className = "text-lg" }: { className?: string }) {
  return (
    <span className={`font-semibold tracking-tight ${className}`}>
      DOC<span className="text-primary">NYX</span>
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
