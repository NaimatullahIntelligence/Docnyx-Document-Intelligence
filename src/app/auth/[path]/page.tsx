import { notFound } from "next/navigation";
import { viewPaths } from "@better-auth-ui/core";
import { Auth } from "@/components/auth/auth";
import { T } from "@/components/i18n/text";

const AUTH_PATHS = new Set<string>(Object.values(viewPaths.auth));

export default async function AuthPage({ params }: { params: Promise<{ path: string }> }) {
  const { path } = await params;

  if (!AUTH_PATHS.has(path)) {
    notFound();
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center py-16" style={{ paddingInline: "var(--gutter)" }}>
      <div className="w-full max-w-sm animate-fade-in motion-reduce:animate-none">
        {path === "sign-in" ? (
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-semibold"><T k="auth.signInHeading" /></h1>
            <p className="mt-2 text-sm text-muted-foreground"><T k="auth.signInIntro" /></p>
          </div>
        ) : path === "sign-up" ? (
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-semibold"><T k="auth.createHeading" /></h1>
            <p className="mt-2 text-sm text-muted-foreground"><T k="auth.createIntro" /></p>
          </div>
        ) : null}
        <Auth path={path} />
      </div>
    </div>
  );
}
