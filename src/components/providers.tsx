"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { AuthProvider } from "@/components/auth/auth-provider";
import { DirectionProvider } from "@/components/direction";
import { Toaster } from "@/components/ui/sonner";
import { authClient } from "@/lib/auth-client";
import { PASSWORD_MIN_LENGTH } from "@/lib/product-facts";
import { useT } from "@/components/i18n/text";
import { getQueryClient } from "@/lib/query-client";
import { applyTextSize, storedTextSize } from "@/lib/text-size";

function AuthWithLocalization({ children }: { children: ReactNode }) {
  const router = useRouter();
  const t = useT();
  // Stage 9H: exact dictionary matches override better-auth-ui
  // localization defaults; the rest stay library English until
  // Ashu copy releases (docs/architecture/auth-ui-strings-audit.md).
  const localization = {
    auth: {
      callbackContinue: t("term.continue"),
      callbackEmailVerifiedTitle: t("auth.verifySuccessHeading"),
      callbackExpiredLinkTitle: t("auth.verifyExpiredHeading"),
      account: t("settings.account"),
      alreadyHaveAnAccount: t("auth.createHaveAccount"),
      confirmPassword: t("form.confirm_password"),
      checkYourEmailTitle: t("auth.verifySentHeading"),
      hidePassword: t("aria.hide_password"),
      name: t("account.labelName"),
      namePlaceholder: t("account.labelName"),
      newPassword: t("form.new_password"),
      newPasswordPlaceholder: t("form.new_password"),
      password: t("form.password"),
      passwordPlaceholder: t("form.password"),
      sendResetLink: t("auth.forgotButton"),
      showPassword: t("aria.show_password"),
    },
    settings: {
      account: t("settings.account"),
      reauthenticationTitle: t("session.signInAgainButton"),
      reauthenticationAction: t("session.signInAgainButton"),
      cancel: t("term.cancel"),
      changeEmail: t("settings.changeEmail"),
      changePassword: t("settings.changePassword"),
      delete: t("term.delete"),
      optional: t("form.optional"),
      saveChanges: t("form.save_changes"),
      settings: t("settings.title"),
    },
  };
  return (
    <AuthProvider
      authClient={authClient}
      redirectTo="/library"
      emailAndPassword={{ requireEmailVerification: false, minPasswordLength: PASSWORD_MIN_LENGTH }}
      localization={localization}
      navigate={({ to, replace }) => {
        if (replace) {
          router.replace(to);
        } else {
          router.push(to);
        }
        router.refresh();
      }}
      Link={Link}
    >
      {children}
      <Toaster />
    </AuthProvider>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();

  // Wave 3: re-apply the stored in-app text size on load.
  useEffect(() => {
    applyTextSize(storedTextSize());
  }, []);

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <DirectionProvider>
        <QueryClientProvider client={queryClient}>
          <AuthWithLocalization>{children}</AuthWithLocalization>
        </QueryClientProvider>
      </DirectionProvider>
    </ThemeProvider>
  );
}
