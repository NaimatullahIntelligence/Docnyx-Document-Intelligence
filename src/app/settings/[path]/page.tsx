import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { viewPaths } from "@better-auth-ui/core";
import { Settings } from "@/components/auth/settings/settings";
import { PageShell } from "@/components/page-header";
import { auth } from "@/lib/auth";
import { T } from "@/components/i18n/text";

const SETTINGS_PATHS = new Set<string>(Object.values(viewPaths.settings));

export default async function SettingsPage({ params }: { params: Promise<{ path: string }> }) {
  const { path } = await params;

  if (!SETTINGS_PATHS.has(path)) {
    notFound();
  }

  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect(`/auth/sign-in?redirectTo=/settings/${path}`);
  }

  return (
    <PageShell width="narrow">
      <h1 className="text-2xl font-semibold tracking-tight"><T k="settings.title" /></h1>
      <div className="mt-8">
        <Settings path={path} />
      </div>
    </PageShell>
  );
}
