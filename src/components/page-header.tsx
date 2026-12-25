import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { AriaNav, T } from "@/components/i18n/text";
import type { StringKey } from "@/lib/i18n/strings";

export type Crumb = { label?: string; labelKey?: StringKey; href?: string };

const WIDTHS = {
  wide: "var(--page-max)",
  default: "64rem",
  narrow: "48rem",
} as const;

export function PageShell({
  width = "wide",
  className,
  children,
}: {
  width?: keyof typeof WIDTHS;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn("mx-auto w-full py-10 sm:py-12", className)}
      style={{ maxWidth: WIDTHS[width], paddingInline: "var(--gutter)" }}
    >
      {children}
    </div>
  );
}

export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  if (items.length === 0) return null;
  return (
    <AriaNav labelKey="ariaLabels.breadcrumbNav" className={className}>
      <ol className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.labelKey ?? item.label}-${index}`} className="flex items-center gap-1">
              {index > 0 ? (
                <ChevronRight className="size-3 shrink-0 opacity-60 rtl:rotate-180" aria-hidden="true" />
              ) : null}
              {item.href && !last ? (
                <Link
                  href={item.href}
                  className="rounded-sm transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {item.labelKey ? <T k={item.labelKey} /> : item.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className={last ? "text-foreground" : undefined}>
                  {item.labelKey ? <T k={item.labelKey} /> : item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </AriaNav>
  );
}

export function PageHeader({
  crumbs,
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  crumbs?: Crumb[];
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("space-y-4", className)}>
      {crumbs?.length ? <Breadcrumbs items={crumbs} /> : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl space-y-3">
          {eyebrow ? (
            <p className="text-xs font-medium uppercase tracking-wide text-primary">{eyebrow}</p>
          ) : null}
          <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h1>
          {description ? (
            <p className="text-muted-foreground text-pretty">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}
