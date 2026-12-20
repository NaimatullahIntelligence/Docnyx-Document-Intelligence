import Link from "next/link";
import { TOOLS, CATEGORY_LABELS, CATEGORY_ORDER } from "@/lib/tools/catalog";

export function SiteFooter() {
  return (
    <footer className="border-t bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid gap-10 md:grid-cols-4">
          <div>
            <p className="text-lg font-semibold">
              DOC<span className="text-blue-600">NYX</span>
            </p>
            <p className="mt-2 max-w-xs text-sm text-muted-foreground">
              Document intelligence for people who work with documents every day. Convert, OCR, analyse and ask questions
              with evidence.
            </p>
          </div>

          {CATEGORY_ORDER.slice(0, 3).map((category) => (
            <div key={category}>
              <p className="text-sm font-semibold">{CATEGORY_LABELS[category]}</p>
              <ul className="mt-3 space-y-2">
                {TOOLS.filter((tool) => tool.category === category)
                  .slice(0, 5)
                  .map((tool) => (
                    <li key={tool.slug}>
                      <Link href={`/tools/${tool.slug}`} className="text-sm text-muted-foreground hover:text-foreground">
                        {tool.name}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} DOCNYX. All rights reserved.</p>
          <p>
            Files are processed for your request only and are not used to train models. Electronic signatures and legally
            recognised digital signatures are not interchangeable.
          </p>
        </div>
      </div>
    </footer>
  );
}
