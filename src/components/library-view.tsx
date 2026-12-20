"use client";

import { useState } from "react";
import Link from "next/link";
import { FileText, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useLibrary } from "@/lib/store";

export function LibraryView() {
  const entries = useLibrary((state) => state.entries);
  const removeEntry = useLibrary((state) => state.removeEntry);
  const clear = useLibrary((state) => state.clear);
  const [filter, setFilter] = useState("");

  const visible = entries.filter((entry) =>
    filter ? `${entry.name} ${entry.toolLabel}`.toLowerCase().includes(filter.toLowerCase()) : true,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <input
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Filter by file or tool…"
          className="h-10 w-full max-w-xs rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-blue-500/40"
        />
        <div className="ml-auto flex items-center gap-2">
          <Badge variant="secondary">{entries.length} jobs</Badge>
          {entries.length > 0 ? (
            <Button variant="ghost" size="sm" onClick={clear}>
              Clear all
            </Button>
          ) : null}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center">
          <FileText className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-3 font-medium">No documents yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Every tool you run is recorded here so you can revisit what you processed. Nothing is uploaded to an account —
            this history lives in your browser.
          </p>
          <Button asChild className="mt-6">
            <Link href="/tools">Open a document</Link>
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-muted/50 text-left">
                <th className="px-4 py-3 font-medium">Document</th>
                <th className="px-4 py-3 font-medium">Tool</th>
                <th className="px-4 py-3 font-medium">Size</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Processed</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {visible.map((entry) => (
                <tr key={entry.id} className="border-t">
                  <td className="px-4 py-3">
                    <span className="block max-w-xs truncate font-medium">{entry.name}</span>
                    {entry.note ? <span className="text-xs text-muted-foreground">{entry.note}</span> : null}
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/tools/${entry.tool}`} className="text-blue-600 hover:underline">
                      {entry.toolLabel}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{(entry.size / 1024).toFixed(0)} KB</td>
                  <td className="px-4 py-3">
                    {entry.status === "completed" ? (
                      <Badge variant="secondary" className="text-emerald-700">
                        completed
                      </Badge>
                    ) : (
                      <Badge variant="destructive">failed</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(entry.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="ghost" size="icon" onClick={() => removeEntry(entry.id)}>
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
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
