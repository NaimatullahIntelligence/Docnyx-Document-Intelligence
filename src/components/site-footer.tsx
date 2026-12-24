import Link from "next/link";

const PRODUCT = [
  { href: "/os", label: "Document workspace" },
  { href: "/tools", label: "All tools" },
  { href: "/cv", label: "CV & career" },
  { href: "/chat", label: "AI chat" },
  { href: "/automations", label: "Automations" },
  { href: "/pricing", label: "Pricing" },
];

const CV_LINKS = [
  { href: "/cv/builder", label: "CV builder" },
  { href: "/cv/templates", label: "Templates" },
  { href: "/guides", label: "CV guides" },
  { href: "/cv/import", label: "Import a CV" },
  { href: "/cv/job-match", label: "Job matcher" },
  { href: "/cv/cover-letter", label: "Cover letters" },
];

const ACCOUNT = [
  { href: "/library", label: "My documents" },
  { href: "/auth/sign-in", label: "Sign in" },
  { href: "/auth/sign-up", label: "Create account" },
  { href: "/privacy", label: "Privacy" },
];

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="rounded-sm text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="container-page py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="max-w-sm">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-md font-semibold tracking-tight focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <span
                aria-hidden="true"
                className="grid size-8 place-items-center rounded-lg bg-primary text-xs font-bold text-primary-foreground"
              >
                D
              </span>
              <span className="text-base">
                DOC<span className="text-primary">NYX</span>
              </span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Document intelligence for people who work with documents every day.
              Convert, OCR, analyse and ask questions with evidence.
            </p>
          </div>

          <FooterColumn title="Product" links={PRODUCT} />
          <FooterColumn title="CV & career" links={CV_LINKS} />
          <FooterColumn title="Account" links={ACCOUNT} />
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} DOCNYX. All rights reserved.</p>
          <p className="max-w-xl text-start sm:text-end">
            Files are processed for your request only and are not used to train
            models. Electronic signatures and legally recognised digital
            signatures are not interchangeable.
          </p>
        </div>
      </div>
    </footer>
  );
}
