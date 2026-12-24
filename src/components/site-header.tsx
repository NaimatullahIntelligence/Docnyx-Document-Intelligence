import Link from "next/link";
import { headers } from "next/headers";
import { Button } from "@/components/ui/button";
import { AccountMenu } from "@/components/account-menu";
import { DirectionToggle } from "@/components/direction-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { MobileNav } from "@/components/mobile-nav";
import { CommandPaletteTrigger } from "@/components/command-palette";
import { T } from "@/components/i18n/text";
import { auth } from "@/lib/auth";

const NAV = [
  { href: "/tools", key: "nav.tools" as const },
  { href: "/cv", key: "nav.cv" as const },
  { href: "/guides", key: "nav.guides" as const },
  { href: "/chat", key: "nav.chat" as const },
  { href: "/automations", key: "nav.automations" as const },
  { href: "/pricing", key: "nav.pricing" as const },
];

export async function SiteHeader() {
  const session = await auth.api.getSession({ headers: await headers() });
  const signedIn = Boolean(session?.user);

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <div className="container-page flex h-16 items-center gap-2">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-md font-semibold tracking-tight focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <span
            aria-hidden="true"
            className="grid size-9 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground shadow-xs"
          >
            D
          </span>
          <span className="text-lg">
            DOC<span className="text-primary">NYX</span>
          </span>
        </Link>

        <nav aria-label="Primary" className="ms-3 hidden items-center gap-0.5 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground focus-visible:bg-accent focus-visible:text-foreground"
            >
              <T k={item.key} />
            </Link>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-1">
          <CommandPaletteTrigger />
          <span aria-hidden="true" className="mx-1 hidden h-5 w-px bg-border md:block" />
          <div className="hidden items-center gap-0.5 sm:flex">
            <DirectionToggle />
            <ThemeToggle />
            <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />
          </div>
          <div className="hidden lg:block">
            <AccountMenu signedIn={signedIn} />
          </div>
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href="/tools">
              <T k="nav.open" />
            </Link>
          </Button>
          <MobileNav signedIn={signedIn} />
        </div>
      </div>
    </header>
  );
}
