"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Copy, FileText, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { CV_TEMPLATES_BY_ID } from "@/lib/cv/templates";
import type { CvDocument } from "@/lib/cv/model";

export type CvVersionSummary = {
  id: string;
  name: string;
  templateId: string;
  targetRole: string | null;
  createdAt: string;
  updatedAt: string;
};

type FullCvResponse = {
  ok: boolean;
  error?: string;
  cv?: CvVersionSummary & { content: CvDocument };
};

const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" });

export function CvVersions({ initial }: { initial: CvVersionSummary[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function duplicate(row: CvVersionSummary) {
    setBusyId(row.id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/cv/versions?id=${encodeURIComponent(row.id)}`);
      const data = (await res.json()) as FullCvResponse;
      if (!data.ok || !data.cv) {
        setError(data.error ?? "Could not open that CV.");
        return;
      }

      const copyName = `${row.name} (copy)`;
      const copy: CvDocument = { ...data.cv.content, id: crypto.randomUUID(), name: copyName };
      const saveRes = await fetch("/api/cv/versions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: copyName, templateId: data.cv.templateId, cv: copy }),
      });
      const saved = (await saveRes.json()) as { ok: boolean; error?: string; id?: string };
      if (!saved.ok || !saved.id) {
        setError(saved.error ?? "Could not duplicate that CV.");
        return;
      }

      setNotice("Copy created. Opening it in the builder…");
      router.push(`/cv/builder?cv=${encodeURIComponent(saved.id)}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not duplicate that CV.");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(id: string) {
    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/cv/versions?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!data.ok) {
        setError(data.error ?? "Could not delete that CV.");
        return;
      }
      setRows((current) => current.filter((row) => row.id !== id));
      setNotice("CV deleted from your account.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not delete that CV.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {rows.length} saved {rows.length === 1 ? "CV" : "CVs"}. Only you can see these files; delete any version at
          any time.
        </p>
        <Button asChild>
          <Link href="/cv/builder">
            <Plus className="mr-2 h-4 w-4" />
            New CV
          </Link>
        </Button>
      </div>

      {error ? (
        <p className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      ) : null}

      {notice ? (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-400">
          {notice}
        </p>
      ) : null}

      {rows.length === 0 ? (
        <div className="rounded-xl border bg-card p-8 text-center">
          <FileText className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-3 font-medium">No saved CVs yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            Build a CV in the browser, sign in, and save it here. You can then duplicate it for a different job without
            touching the original.
          </p>
          <Button asChild className="mt-5">
            <Link href="/cv/builder">Open the CV builder</Link>
          </Button>
        </div>
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => {
            const template = CV_TEMPLATES_BY_ID.get(row.templateId);
            const busy = busyId === row.id;
            return (
              <li
                key={row.id}
                className="flex flex-col gap-4 rounded-xl border bg-card p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-medium">{row.name}</p>
                    {row.targetRole ? (
                      <Badge variant="secondary" className="text-[10px]">
                        {row.targetRole}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {template?.name ?? row.templateId} · updated{" "}
                    {dateFormat.format(new Date(row.updatedAt))}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/cv/builder?cv=${encodeURIComponent(row.id)}`}>Open</Link>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void duplicate(row)}
                    disabled={busy}
                    aria-label={`Duplicate ${row.name}`}
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Copy className="h-4 w-4" />}
                    <span className="ml-1.5">Duplicate</span>
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        aria-label={`Delete ${row.name}`}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete “{row.name}”?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This removes the saved CV from your account permanently. Downloads you have already made are
                          not affected.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Keep it</AlertDialogCancel>
                        <AlertDialogAction onClick={() => void remove(row.id)}>Delete CV</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
