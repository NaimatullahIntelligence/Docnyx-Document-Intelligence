import { notFound } from "next/navigation";
import { viewPaths } from "@better-auth-ui/core";
import { Auth } from "@/components/auth/auth";

const AUTH_PATHS = new Set<string>(Object.values(viewPaths.auth));

export default async function AuthPage({ params }: { params: Promise<{ path: string }> }) {
  const { path } = await params;

  if (!AUTH_PATHS.has(path)) {
    notFound();
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center py-16" style={{ paddingInline: "var(--gutter)" }}>
      <div className="w-full max-w-sm animate-fade-in motion-reduce:animate-none">
        <Auth path={path} />
      </div>
    </div>
  );
}
