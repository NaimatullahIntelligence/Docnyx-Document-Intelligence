"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Copy, Loader2, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { useT } from "@/components/i18n/text";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { formatFileSize } from "@/lib/i18n/format";
import { PrintButton } from "@/components/print-button";

type DocumentRecord = {
  id: string;
  name: string;
  tool: string;
  toolLabel: string;
  size: number;
  pages: number | null;
  status: "completed" | "failed";
  note: string | null;
  preview: string | null;
  createdAt: string;
};

/**
 * Document detail surface (Stage 5X). Frontend wiring only over the
 * existing GET/PATCH /api/documents/[id] and DELETE /api/documents
 * endpoints. All copy comes from the bilingual dictionary; the
 * Arabic/English switch follows the app direction preference.
 */
export function DocumentDetailView({ id }: { id: string }) {
  const t = useT();
  const router = useRouter();
  const [doc, setDoc] = useState<DocumentRecord | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "not-found" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [busy, setBusy] = useState(false);
  const [copy, setCopy] = useState<{ id: string; name: string } | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`/api/documents/${encodeURIComponent(id)}`);
        const data = (await res.json()) as { ok: boolean; error?: string; document?: DocumentRecord };
        if (cancelled) return;
        if (res.status === 404 || !data.ok) {
          setState(res.status === 404 ? "not-found" : "error");
          setError(data.error ?? null);
          return;
        }
        setDoc(data.document ?? null);
        setState("ready");
      } catch {
        if (!cancelled) setState("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function saveRename() {
    if (!doc || !draftName.trim()) return;
    setBusy(true);
    setSaved(false);
    try {
      const res = await fetch(`/api/documents/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: draftName.trim() }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string; document?: DocumentRecord };
      if (!data.ok) {
        setError(data.error ?? null);
        return;
      }
      setDoc(data.document ?? doc);
      setRenaming(false);
      setSaved(true);
    } catch {
      setError(null);
    } finally {
      setBusy(false);
    }
  }

  async function duplicateDocument() {
    if (!doc) return;
    setBusy(true);
    setCopyFailed(false);
    try {
      const res = await fetch(`/api/documents/${encodeURIComponent(id)}/duplicate`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        ok: boolean;
        document?: { id: string; name: string };
      };
      if (!data.ok || !data.document) {
        setCopyFailed(true);
        return;
      }
      setCopy(data.document);
    } catch {
      setCopyFailed(true);
    } finally {
      setBusy(false);
    }
  }

  async function deleteDocument() {
    if (!doc) return;
    if (!window.confirm(t("state.deleteConfirm"))) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/documents?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!data.ok) {
        setError(data.error ?? null);
        return;
      }
      router.push("/library");
    } catch {
      setError(null);
    } finally {
      setBusy(false);
    }
  }

  if (state === "loading") {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin rtl:rotate-180" />
        {t("documentDetail.previewLoading")}
      </p>
    );
  }

  if (state === "not-found" || !doc) {
    return (
      <div className="rounded-xl border border-dashed p-12 text-center">
        <p className="font-medium">{t("documentDetail.notFoundHeading")}</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
          {t("documentDetail.notFoundBody")}
        </p>
        <Button asChild className="mt-6">
          <Link href="/library">{t("documentDetail.backLink")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <Link href="/library" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
        {t("documentDetail.backLink")}
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="max-w-xl truncate text-2xl font-semibold">{doc.name}</h1>
        <Badge variant={doc.status === "completed" ? "success" : "destructive"}>{doc.status}</Badge>
      </div>
      {saved ? <p className="mt-2 text-sm text-muted-foreground">{t("state.saved")}</p> : null}
      {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}

      <section className="mt-8 rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">{t("documentDetail.detailsHeading")}</h2>
        <dl className="mt-3 space-y-1 text-sm text-muted-foreground">
          <div>{t("documentDetail.metaName").replace("{filename}", doc.name)}</div>
          <div>{t("documentDetail.metaSource").replace("{source}", doc.toolLabel)}</div>
          <div>{t("workspace.metaSize").replace("{size}", formatFileSize(doc.size))}</div>
          <div>
            {t("workspace.metaCreated").replace(
              "{date}",
              new Date(doc.createdAt).toLocaleString(),
            )}
          </div>
          {doc.note ? <div>{doc.note}</div> : null}
        </dl>

        {renaming ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Input
              value={draftName}
              onChange={(event) => setDraftName(event.target.value)}
              aria-label={t("workspace.renameDialogHeading")}
              className="max-w-sm"
            />
            <Button onClick={() => void saveRename()} disabled={busy || !draftName.trim()}>
              {t("term.save")}
            </Button>
            <Button variant="ghost" onClick={() => setRenaming(false)} disabled={busy}>
              {t("term.cancel")}
            </Button>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2 print:hidden">
            <Button
              variant="outline"
              onClick={() => {
                setDraftName(doc.name);
                setRenaming(true);
              }}
            >
              <Pencil className="me-1 h-4 w-4" />
              {t("workspace.actionRename")}
            </Button>
            <Button asChild variant="outline">
              <Link href={`/tools/${doc.tool}`}>
                <RefreshCw className="me-1 h-4 w-4" />
                {t("documentDetail.actionConvertAgain")}
              </Link>
            </Button>
            <PrintButton documentName={doc.name} />
            <Button
              variant="outline"
              onClick={() => void duplicateDocument()}
              disabled={busy}
              aria-label={t("duplicate.ariaDocument").replace("{document_name}", doc.name)}
            >
              <Copy className="me-1 h-4 w-4" />
              {busy ? t("duplicate.making") : t("duplicate.documentButton")}
            </Button>
            <Button variant="outline" onClick={() => void deleteDocument()} disabled={busy}>
              <Trash2 className="me-1 h-4 w-4" />
              {t("term.delete")}
            </Button>
          </div>
        )}
      </section>

      {copy ? (
        <p role="status" className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {t("duplicate.success").replace("{name}", copy.name)}
          <Link href={`/library/${copy.id}`} className="font-medium text-primary underline-offset-4 hover:underline">
            {t("duplicate.openCopyButton")}
          </Link>
        </p>
      ) : null}
      {copyFailed ? (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {t("duplicate.failed")}
        </p>
      ) : null}

      <section className="mt-6 rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">{t("documentDetail.previewHeading")}</h2>
        {doc.preview ? (
          <pre
            aria-label={t("documentDetail.ariaPreview").replace("{filename}", doc.name)}
            className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap rounded-lg bg-muted/50 p-4 text-sm"
          >
            {doc.preview}
          </pre>
        ) : (
          <div className="mt-3">
            <p className="font-medium">{t("documentDetail.previewUnavailableHeading")}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("documentDetail.previewUnavailableBody")}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
