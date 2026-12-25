"use client";

import { Printer } from "lucide-react";
import { useT } from "@/components/i18n/text";
import { Button } from "@/components/ui/button";

/**
 * Shared print action (Stage 5Z). Uses the browser print dialog with the
 * print stylesheet in globals.css; copy comes from the dictionary.
 */
export function PrintButton({
  kind = "document",
  documentName,
}: {
  kind?: "document" | "cv";
  documentName?: string;
}) {
  const t = useT();
  const label = kind === "cv" ? t("print.printCvButton") : t("print.printDocumentButton");
  const ariaLabel = documentName
    ? t("print.ariaPrintDocument").replace("{document_name}", documentName)
    : label;
  return (
    <Button
      variant="outline"
      className="print:hidden"
      aria-label={ariaLabel}
      onClick={() => window.print()}
    >
      <Printer className="me-1 h-4 w-4" />
      {label}
    </Button>
  );
}
