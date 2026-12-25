"use client";

import { useCallback, type ReactNode } from "react";
import { useDirection } from "@/components/direction";
import { langFromDirection, t, type StringKey } from "@/lib/i18n/strings";

export function useT() {
  const { direction } = useDirection();
  const lang = langFromDirection(direction);
  return useCallback((key: StringKey) => t(lang, key), [lang]);
}

/**
 * Renders a string from the bilingual dictionary. Place inside the
 * DirectionProvider tree (the app root provides one). Defaults to English
 * during SSR, then switches to Arabic when the stored preference is RTL.
 */
export function T({ k }: { k: StringKey }) {
  const translate = useT();
  return <>{translate(k)}</>;
}

/** Nav landmark whose aria-label comes from the dictionary (Ashu v8 chunk 3). */
export function AriaNav({
  labelKey,
  className,
  children,
}: {
  labelKey: StringKey;
  className?: string;
  children: ReactNode;
}) {
  const translate = useT();
  return (
    <nav aria-label={translate(labelKey)} className={className}>
      {children}
    </nav>
  );
}
