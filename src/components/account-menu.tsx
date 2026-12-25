"use client";

import Link from "next/link";
import { FolderOpen } from "lucide-react";
import { UserButton } from "@/components/auth/user/user-button";
import { Button } from "@/components/ui/button";
import { useT } from "@/components/i18n/text";

export function AccountMenu({ signedIn }: { signedIn: boolean }) {
  const t = useT();
  if (!signedIn) {
    return (
      <div className="flex items-center gap-2">
        <Button asChild size="sm" variant="ghost">
          <Link href="/auth/sign-in">{t("account.signIn")}</Link>
        </Button>
        <Button asChild size="sm" variant="outline">
          <Link href="/auth/sign-up">{t("account.signUp")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <UserButton
      size="default"
      variant="outline"
      className="h-9"
      links={[
        {
          label: t("nav.library"),
          href: "/library",
          icon: <FolderOpen className="h-4 w-4 text-muted-foreground" />,
          visibility: "authenticated",
        },
      ]}
    />
  );
}
