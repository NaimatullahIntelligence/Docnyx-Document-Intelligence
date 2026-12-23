"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/auth/auth-provider";
import { DirectionProvider } from "@/components/direction";
import { Toaster } from "@/components/ui/sonner";
import { authClient } from "@/lib/auth-client";
import { getQueryClient } from "@/lib/query-client";

export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = getQueryClient();

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <DirectionProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider
            authClient={authClient}
            redirectTo="/library"
            emailAndPassword={{ requireEmailVerification: false }}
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
        </QueryClientProvider>
      </DirectionProvider>
    </ThemeProvider>
  );
}
