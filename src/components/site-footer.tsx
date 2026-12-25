import Link from "next/link";
import { T } from "@/components/i18n/text";
import type { StringKey } from "@/lib/i18n/strings";

const PRODUCT = [
  { href: "/os", key: "nav.os" as const },
  { href: "/tools", key: "nav.tools" as const },
  { href: "/cv", key: "nav.cv" as const },
  { href: "/chat", key: "nav.chat" as const },
  { href: "/automations", key: "nav.automations" as const },
  { href: "/pricing", key: "nav.pricing" as const },
];

const CV_LINKS = [
  { href: "/cv/builder", key: "cv.builder" as const },
  { href: "/cv/templates", key: "cv.templates" as const },
  { href: "/guides", key: "nav.guides" as const },
  { href: "/cv/import", key: "cv.importLink" as const },
  { href: "/cv/job-match", key: "cv.jobMatch" as const },
  { href: "/cv/cover-letter", key: "cv.coverLetter" as const },
];

const ACCOUNT = [
  { href: "/library", key: "nav.library" as const },
  { href: "/auth/sign-in", key: "account.signIn" as const },
  { href: "/auth/sign-up", key: "account.signUp" as const },
  { href: "/privacy", key: "account.privacy" as const },
];

function FooterColumn({
  title,
  links,
}: {
  title: React.ReactNode;
  links: { href: string; key: StringKey }[];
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
              <T k={link.key} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer id="footer" className="border-t border-border bg-muted/30">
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
              <T k="footer.tagline" />
            </p>
          </div>

          <FooterColumn title={<T k="footer.product" />} links={PRODUCT} />
          <FooterColumn title={<T k="footer.cv" />} links={CV_LINKS} />
          <FooterColumn title={<T k="footer.account" />} links={ACCOUNT} />
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} DOCNYX. All rights reserved.</p>
          <p className="max-w-xl text-start sm:text-end">
            <T k="footer.note" />
          </p>
        </div>
      </div>
    </footer>
  );
}
