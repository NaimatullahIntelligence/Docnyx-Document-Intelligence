"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useT } from "@/components/i18n/text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

/**
 * Account overview surface (Stage 6F). Profile summary from the existing
 * session, links into the existing settings surfaces, sign-out through the
 * existing auth client. All copy from the bilingual dictionary; the
 * delete-account copy stays unpublished (placeholder policy note).
 */
export function AccountView({
  name,
  email,
  emailVerified,
}: {
  name: string;
  email: string;
  emailVerified: boolean;
}) {
  const t = useT();
  const router = useRouter();
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    try {
      await authClient.signOut();
      router.push("/");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">{t("account.heading")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("account.intro")}</p>
      </div>

      <section className="rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">{t("account.profileHeading")}</h2>
        <dl className="mt-3 space-y-1 text-sm text-muted-foreground">
          <div>
            {t("account.labelName")}: {name}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span>{email}</span>
            <Badge variant={emailVerified ? "success" : "outline"}>
              {emailVerified ? t("account.emailVerified") : t("account.emailNotVerified")}
            </Badge>
          </div>
        </dl>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/settings/appearance"
          className="rounded-xl border bg-card p-5 transition hover:border-primary/30"
        >
          <p className="font-medium">{t("appearance.heading")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("account.languageBody")}</p>
        </Link>
        <Link
          href="/settings/billing"
          className="rounded-xl border bg-card p-5 transition hover:border-primary/30"
        >
          <p className="font-medium">{t("billing.title")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("settings.viewInvoices")}</p>
        </Link>
      </section>

      <section>
        {confirmingSignOut ? (
          <div className="rounded-xl border bg-card p-5">
            <p className="font-medium">{t("account.signOutConfirmHeading")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("account.signOutConfirmBody")}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button type="button" onClick={() => void signOut()} disabled={busy}>
                {t("account.signOutButton")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setConfirmingSignOut(false)}
                disabled={busy}
              >
                {t("term.cancel")}
              </Button>
            </div>
          </div>
        ) : (
          <Button type="button" variant="outline" onClick={() => setConfirmingSignOut(true)}>
            {t("account.signOutButton")}
          </Button>
        )}
      </section>
    </div>
  );
}
