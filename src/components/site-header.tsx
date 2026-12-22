import Link from "next/link";
import { headers } from "next/headers";
import { Button } from "@/components/ui/button";
import { AccountMenu } from "@/components/account-menu";
import { auth } from "@/lib/auth";

export async function SiteHeader() {
  const session = await auth.api.getSession({ headers: await headers() });

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
            D
          </span>
          <span className="text-lg">
            DOC<span className="text-blue-600">NYX</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <Link href="/tools" className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
            All tools
          </Link>
          <Link href="/cv" className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
            CV &amp; career
          </Link>
          <Link href="/chat" className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
            AI Chat
          </Link>
          <Link href="/library" className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
            My Documents
          </Link>
          <Link href="/automations" className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
            Automations
          </Link>
          <Link href="/pricing" className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
            Pricing
          </Link>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <AccountMenu signedIn={Boolean(session?.user)} />
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href="/tools">Open a document</Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="md:hidden">
            <Link href="/tools">Tools</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
