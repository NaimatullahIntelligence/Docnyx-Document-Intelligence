import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { viewPaths } from "@better-auth-ui/core";
import { Settings } from "@/components/auth/settings/settings";
import { auth } from "@/lib/auth";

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
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <div className="mt-8">
        <Settings path={path} />
      </div>
    </div>
  );
}
