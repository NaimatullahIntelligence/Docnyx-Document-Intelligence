"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { DirectionToggle } from "@/components/direction-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { useDirection } from "@/components/direction";

const LINKS = [
  { href: "/os", label: "Document workspace" },
  { href: "/tools", label: "All tools" },
  { href: "/cv", label: "CV & career" },
  { href: "/guides", label: "CV guides" },
  { href: "/chat", label: "AI chat" },
  { href: "/library", label: "My documents" },
  { href: "/automations", label: "Automations" },
  { href: "/pricing", label: "Pricing" },
];

export function MobileNav({ signedIn = false }: { signedIn?: boolean }) {
  const [open, setOpen] = useState(false);
  const { direction } = useDirection();

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side={direction === "rtl" ? "left" : "right"}
        className="w-[min(20rem,85vw)] p-0"
      >
        <SheetHeader className="border-b px-5 py-4 text-start">
          <SheetTitle className="text-base">Menu</SheetTitle>
        </SheetHeader>
        <nav aria-label="Mobile" className="flex flex-col gap-1 overflow-y-auto p-3">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground focus-visible:bg-accent focus-visible:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <SheetFooter className="mt-auto gap-3 border-t p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Appearance &amp; direction</span>
            <div className="flex items-center gap-1">
              <DirectionToggle />
              <ThemeToggle />
            </div>
          </div>
          {signedIn ? (
            <Button asChild variant="outline" className="w-full">
              <Link href="/library" onClick={() => setOpen(false)}>
                Open my documents
              </Link>
            </Button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Button asChild variant="outline">
                <Link href="/auth/sign-in" onClick={() => setOpen(false)}>
                  Sign in
                </Link>
              </Button>
              <Button asChild>
                <Link href="/auth/sign-up" onClick={() => setOpen(false)}>
                  Sign up
                </Link>
              </Button>
            </div>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
