"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { T } from "@/components/i18n/text";
import Link from "next/link";
import { FileText, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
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
import { useSession } from "@better-auth-ui/react";
import { authClient } from "@/lib/auth-client";
import { useLibrary } from "@/lib/store";

type RemoteDocument = {
  id: string;
  name: string;
  tool: string;
  toolLabel: string;
  size: number;
  pages: number | null;
  status: "completed" | "failed";
  note: string | null;
  createdAt: string;
};

type Row = {
  id: string;
  remote: boolean;
  name: string;
  tool: string;
  toolLabel: string;
  size: number;
  status: "completed" | "failed";
  note?: string;
  createdAt: number;
};

async function fetchDocuments() {
  const res = await fetch("/api/documents");
  return (await res.json()) as { ok: boolean; error?: string; documents?: RemoteDocument[] };
}

export function LibraryView() {
  const { data: session } = useSession(authClient);
  const localEntries = useLibrary((state) => state.entries);
  const removeEntry = useLibrary((state) => state.removeEntry);
  const [remote, setRemote] = useState<RemoteDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [pendingDelete, setPendingDelete] = useState<Row | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!session?.user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDocuments();
      if (!data.ok) {
        setError(data.error ?? "Could not load your documents.");
        return;
      }
      setRemote(data.documents ?? []);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [session?.user]);

  useEffect(() => {
    if (!session?.user) return;
    let cancelled = false;
    void (async () => {
      try {
        const data = await fetchDocuments();
        if (cancelled) return;
        if (!data.ok) {
          setError(data.error ?? "Could not load your documents.");
          return;
        }
        setRemote(data.documents ?? []);
      } catch {
        if (!cancelled) {
          setError("Could not reach the server. Check your connection and try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session?.user]);

  const rows = useMemo<Row[]>(() => {
    const base: Row[] = (session?.user ? remote : []).map((doc) => ({
      id: doc.id,
      remote: true,
      name: doc.name,
      tool: doc.tool,
      toolLabel: doc.toolLabel,
      size: doc.size,
      status: doc.status,
      note: doc.note ?? undefined,
      createdAt: new Date(doc.createdAt).getTime(),
    }));

    const local: Row[] = localEntries.map((entry) => ({
      id: entry.id,
      remote: false,
      name: entry.name,
      tool: entry.tool,
      toolLabel: entry.toolLabel,
      size: entry.size,
      status: entry.status,
      note: entry.note,
      createdAt: entry.createdAt,
    }));

    return [...base, ...local].sort((a, b) => b.createdAt - a.createdAt);
  }, [remote, localEntries, session?.user]);

  const visible = rows.filter((row) =>
    filter ? `${row.name} ${row.toolLabel}`.toLowerCase().includes(filter.toLowerCase()) : true,
  );

  async function confirmDelete() {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setPendingDelete(null);
    setActionError(null);

    if (target.remote) {
      const res = await fetch(`/api/documents?id=${encodeURIComponent(target.id)}`, { method: "DELETE" });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!data.ok) {
        setActionError(data.error ?? "Could not delete the document.");
        return;
      }
      setRemote((current) => current.filter((doc) => doc.id !== target.id));
      return;
    }

    removeEntry(target.id);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Input
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Filter by file or tool…"
          aria-label="Filter documents"
          className="h-10 w-full max-w-xs"
        />
        <div className="ms-auto flex items-center gap-2">
          <Badge variant="secondary">{rows.length} jobs</Badge>
          {session?.user ? (
            <Button variant="ghost" size="sm" onClick={() => void load()} disabled={loading}>
              {loading ? <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="me-1.5 h-3.5 w-3.5" />}
              Refresh
            </Button>
          ) : null}
        </div>
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {actionError ? <p className="text-sm text-destructive">{actionError}</p> : null}

      {loading && session?.user && rows.length === 0 ? (
        <div className="rounded-xl border border-border" aria-busy="true" aria-live="polite">
          <span className="sr-only">Loading your documents…</span>
          <div className="divide-y divide-border">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="flex items-center gap-4 p-4">
                <Skeleton className="h-9 w-9 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-1/3" />
                  <Skeleton className="h-3 w-1/5" />
                </div>
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center">
          <FileText className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-3 font-medium"><T k="workspace.emptyHeading" /></p>
          <p className="mt-1 text-sm text-muted-foreground"><T k="workspace.emptyBody" /></p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Every tool you run is recorded here so you can revisit what you processed. Files themselves are never
            stored — only the name, the tool and the result summary.
          </p>
          <Button asChild className="mt-6">
            <Link href="/tools">Open a document</Link>
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-muted/50 text-start">
                <th className="px-4 py-3 font-medium">Document</th>
                <th className="px-4 py-3 font-medium">Tool</th>
                <th className="px-4 py-3 font-medium">Size</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Processed</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {visible.map((row) => (
                <tr key={`${row.remote ? "r" : "l"}-${row.id}`} className="border-t">
                  <td className="px-4 py-3">
                    {row.remote ? (
                      <Link href={`/library/${row.id}`} className="block max-w-xs truncate font-medium text-primary hover:underline">
                        {row.name}
                      </Link>
                    ) : (
                      <span className="block max-w-xs truncate font-medium">{row.name}</span>
                    )}
                    {row.note ? <span className="text-xs text-muted-foreground">{row.note}</span> : null}
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/tools/${row.tool}`} className="text-primary hover:underline">
                      {row.toolLabel}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{(row.size / 1024).toFixed(0)} KB</td>
                  <td className="px-4 py-3">
                    {row.status === "completed" ? (
                      <Badge variant="success">
                        completed
                      </Badge>
                    ) : (
                      <Badge variant="destructive">failed</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(row.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-end">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${row.name}`}
                          onClick={() => setPendingDelete(row)}
                        >
                          <Trash2 className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this record?</AlertDialogTitle>
                          <AlertDialogDescription>
                            “{row.name}” will be removed from your history. The original file was never stored, so
                            nothing else is affected.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => void confirmDelete()}>Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
