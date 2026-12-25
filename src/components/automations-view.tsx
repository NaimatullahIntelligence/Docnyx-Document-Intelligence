"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Copy,
  KeyRound,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Webhook,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { AUTOMATION_OPS } from "@/lib/tools/automation-ops";

type Workflow = {
  id: string;
  name: string;
  description: string | null;
  trigger: string;
  enabled: boolean;
  steps: { op: string; options?: Record<string, unknown>; as?: "next" | "export" }[];
  createdAt: string;
};

type ApiKey = {
  id: string;
  name: string;
  prefix: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
};

type WebhookEndpoint = {
  id: string;
  url: string;
  event: string;
  enabled: boolean;
  createdAt: string;
};

type Delivery = {
  id: string;
  url: string;
  event: string;
  status: string;
  attempts: number;
  responseCode: number | null;
  error: string | null;
  createdAt: string;
};

const WEBHOOK_EVENTS = [
  { value: "workflow.completed", label: "Workflow completed" },
  { value: "workflow.failed", label: "Workflow failed" },
  { value: "document.processed", label: "Document processed" },
  { value: "document.failed", label: "Document failed" },
];

export function AutomationsView() {
  return (
    <Tabs defaultValue="workflows" className="space-y-6">
      <TabsList>
        <TabsTrigger value="workflows">Workflows</TabsTrigger>
        <TabsTrigger value="keys">API keys</TabsTrigger>
        <TabsTrigger value="webhooks">Webhooks</TabsTrigger>
      </TabsList>

      <TabsContent value="workflows">
        <WorkflowsPanel />
      </TabsContent>
      <TabsContent value="keys">
        <ApiKeysPanel />
      </TabsContent>
      <TabsContent value="webhooks">
        <WebhooksPanel />
      </TabsContent>
    </Tabs>
  );
}

async function fetchWorkflowsData() {
  const res = await fetch("/api/workflows");
  return (await res.json()) as { ok: boolean; error?: string; workflows?: Workflow[] };
}

async function fetchKeysData() {
  const res = await fetch("/api/api-keys");
  return (await res.json()) as { ok: boolean; error?: string; keys?: ApiKey[] };
}

async function fetchWebhooksData() {
  const [endpointsRes, deliveriesRes] = await Promise.all([
    fetch("/api/webhooks"),
    fetch("/api/webhooks/deliveries"),
  ]);
  const endpointsData = (await endpointsRes.json()) as { ok: boolean; endpoints?: WebhookEndpoint[] };
  const deliveriesData = (await deliveriesRes.json()) as { ok: boolean; deliveries?: Delivery[] };
  return { endpointsData, deliveriesData };
}

function WorkflowsPanel() {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [steps, setSteps] = useState<string[]>(["pdfToText"]);
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState<string | null>(null);
  const [runResult, setRunResult] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchWorkflowsData();
      if (!data.ok) {
        setError(data.error ?? "Could not load your workflows.");
        return;
      }
      setWorkflows(data.workflows ?? []);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await fetchWorkflowsData();
        if (cancelled) return;
        if (!data.ok) {
          setError(data.error ?? "Could not load your workflows.");
          return;
        }
        setWorkflows(data.workflows ?? []);
      } catch {
        if (!cancelled) setError("Could not reach the server. Check your connection and try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function createWorkflow() {
    if (!name.trim() || steps.length === 0) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          trigger: "manual",
          steps: steps.map((op, index) => ({
            op,
            options: {},
            as: index === steps.length - 1 ? "export" : "next",
          })),
        }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!data.ok) {
        setError(data.error ?? "Could not create the workflow.");
        return;
      }
      setName("");
      setSteps(["pdfToText"]);
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function runWorkflow(workflow: Workflow, file: File) {
    setRunning(workflow.id);
    setRunResult(null);
    setError(null);
    try {
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
        reader.onerror = () => reject(new Error("Could not read the file."));
        reader.readAsDataURL(file);
      });

      const res = await fetch(`/api/workflows/${workflow.id}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files: [{ name: file.name, data }] }),
      });
      const result = (await res.json()) as { ok: boolean; error?: string; steps?: { op: string; status: string }[] };

      if (!result.ok) {
        setError(result.error ?? "The workflow failed.");
        return;
      }

      const summary = (result.steps ?? []).map((step) => `${step.op}: ${step.status}`).join(" · ");
      setRunResult(summary || "Completed.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The workflow failed.");
    } finally {
      setRunning(null);
    }
  }

  async function deleteWorkflow(id: string) {
    await fetch(`/api/workflows/${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border bg-card p-5">
        <h3 className="text-sm font-semibold">New workflow</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Chain document operations into one repeatable job. The last step is the exported result.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
          <div>
            <Label htmlFor="workflow-name">Name</Label>
            <Input
              id="workflow-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Invoice intake"
              className="mt-1"
            />
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <Label>Steps</Label>
          {steps.map((op, index) => (
            <div key={`${op}-${index}`} className="flex items-center gap-2">
              <Select value={op} onValueChange={(value) => setSteps((current) => current.map((s, i) => (i === index ? value : s)))}>
                <SelectTrigger className="flex-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AUTOMATION_OPS.map((option) => (
                    <SelectItem key={option.op} value={option.op}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Remove step"
                disabled={steps.length === 1}
                onClick={() => setSteps((current) => current.filter((_, i) => i !== index))}
              >
                <Trash2 className="h-4 w-4 text-muted-foreground" />
              </Button>
            </div>
          ))}
          <Button type="button" size="sm" variant="outline" onClick={() => setSteps((current) => [...current, "pdfToText"])}>
            <Plus className="me-1 h-3.5 w-3.5" /> Add step
          </Button>
        </div>

        <Button className="mt-4" onClick={createWorkflow} disabled={saving || !name.trim()}>
          {saving ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : null}
          {saving ? "Saving…" : "Create workflow"}
        </Button>
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {runResult ? <p className="text-sm text-muted-foreground">Last run — {runResult}</p> : null}

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Your workflows</h3>
        <Button variant="ghost" size="sm" onClick={() => void load()} disabled={loading}>
          {loading ? <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="me-1.5 h-3.5 w-3.5" />}
          Refresh
        </Button>
      </div>

      {workflows.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          No workflows yet. Create one above to chain conversions, compression and watermarking.
        </div>
      ) : (
        <ul className="space-y-3">
          {workflows.map((workflow) => (
            <li key={workflow.id} className="rounded-xl border bg-card p-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{workflow.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {workflow.steps.map((step) => step.op).join(" → ")}
                  </p>
                </div>
                <Badge variant={workflow.enabled ? "secondary" : "outline"}>
                  {workflow.enabled ? "enabled" : "disabled"}
                </Badge>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                  <input
                    type="file"
                    accept="application/pdf"
                    className="text-xs"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void runWorkflow(workflow, file);
                      event.target.value = "";
                    }}
                  />
                  {running === workflow.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                  Run
                </label>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label={`Delete ${workflow.name}`}>
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete this workflow?</AlertDialogTitle>
                      <AlertDialogDescription>
                        “{workflow.name}” and its run history will be removed. This cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => void deleteWorkflow(workflow.id)}>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ApiKeysPanel() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [secret, setSecret] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchKeysData();
      if (!data.ok) {
        setError(data.error ?? "Could not load your API keys.");
        return;
      }
      setKeys(data.keys ?? []);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await fetchKeysData();
        if (cancelled) return;
        if (!data.ok) {
          setError(data.error ?? "Could not load your API keys.");
          return;
        }
        setKeys(data.keys ?? []);
      } catch {
        if (!cancelled) setError("Could not reach the server. Check your connection and try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function createKey() {
    setError(null);
    const res = await fetch("/api/api-keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim() }),
    });
    const data = (await res.json()) as { ok: boolean; error?: string; secret?: string };
    if (!data.ok || !data.secret) {
      setError(data.error ?? "Could not create the API key.");
      return;
    }
    setSecret(data.secret);
    setName("");
    await load();
  }

  async function revoke(id: string) {
    await fetch(`/api/api-keys?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border bg-card p-5">
        <h3 className="text-sm font-semibold">Create an API key</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Keys authenticate requests to the public API. The secret is shown once and stored hashed.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Production server"
            aria-label="API key name"
            className="max-w-xs"
          />
          <Button onClick={createKey} disabled={loading}>
            <KeyRound className="me-2 h-4 w-4" /> Create key
          </Button>
        </div>

        {secret ? (
          <div className="mt-4 rounded-lg border border-info/40 bg-info/10 p-3 text-sm">
            <p className="font-medium">Copy this key now — it will not be shown again.</p>
            <div className="mt-2 flex items-center gap-2">
              <code className="flex-1 overflow-x-auto rounded bg-background px-2 py-1 text-xs">{secret}</code>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  void navigator.clipboard.writeText(secret);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2000);
                }}
              >
                <Copy className="me-1.5 h-3.5 w-3.5" /> {copied ? "Copied" : "Copy"}
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Your keys</h3>
        <Button variant="ghost" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className="me-1.5 h-3.5 w-3.5" /> Refresh
        </Button>
      </div>

      {keys.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          No API keys yet.
        </div>
      ) : (
        <ul className="space-y-2">
          {keys.map((key) => (
            <li key={key.id} className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{key.name}</p>
                <p className="font-mono text-xs text-muted-foreground">
                  {key.prefix}
                  {"…"}
                </p>
              </div>
              {key.revokedAt ? (
                <Badge variant="outline">revoked</Badge>
              ) : (
                <Badge variant="secondary">active</Badge>
              )}
              {key.lastUsedAt ? (
                <span className="text-xs text-muted-foreground">
                  used {new Date(key.lastUsedAt).toLocaleDateString()}
                </span>
              ) : null}
              {!key.revokedAt ? (
                <Button variant="ghost" size="icon" aria-label={`Revoke ${key.name}`} onClick={() => void revoke(key.id)}>
                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function WebhooksPanel() {
  const [endpoints, setEndpoints] = useState<WebhookEndpoint[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [url, setUrl] = useState("");
  const [event, setEvent] = useState("workflow.completed");
  const [secret, setSecret] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { endpointsData, deliveriesData } = await fetchWebhooksData();
      if (endpointsData.ok) setEndpoints(endpointsData.endpoints ?? []);
      if (deliveriesData.ok) setDeliveries(deliveriesData.deliveries ?? []);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const { endpointsData, deliveriesData } = await fetchWebhooksData();
        if (cancelled) return;
        if (endpointsData.ok) setEndpoints(endpointsData.endpoints ?? []);
        if (deliveriesData.ok) setDeliveries(deliveriesData.deliveries ?? []);
      } catch {
        if (!cancelled) setError("Could not reach the server. Check your connection and try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function addEndpoint() {
    setError(null);
    const res = await fetch("/api/webhooks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: url.trim(), event }),
    });
    const data = (await res.json()) as { ok: boolean; error?: string; secret?: string };
    if (!data.ok) {
      setError(data.error ?? "Could not add the webhook.");
      return;
    }
    setSecret(data.secret ?? null);
    setUrl("");
    await load();
  }

  async function removeEndpoint(id: string) {
    await fetch(`/api/webhooks?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border bg-card p-5">
        <h3 className="text-sm font-semibold">Add a webhook</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          DOCNYX signs every call. Verify the <code className="font-mono">X-DOCNYX-Signature</code> header with
          your shared secret before trusting a payload.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_220px_auto]">
          <div>
            <Label htmlFor="webhook-url">Endpoint URL</Label>
            <Input
              id="webhook-url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://example.com/hooks/docnyx"
              className="mt-1"
            />
          </div>
          <div>
            <Label>Event</Label>
            <Select value={event} onValueChange={setEvent}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {WEBHOOK_EVENTS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button onClick={addEndpoint} disabled={!url.trim()}>
              <Webhook className="me-2 h-4 w-4" /> Add
            </Button>
          </div>
        </div>

        {secret ? (
          <div className="mt-4 rounded-lg border border-info/40 bg-info/10 p-3 text-sm">
            <p className="font-medium">Signing secret — copy it now, it is not shown again.</p>
            <code className="mt-2 block overflow-x-auto rounded bg-background px-2 py-1 text-xs">{secret}</code>
          </div>
        ) : null}
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Endpoints</h3>
        <Button variant="ghost" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className="me-1.5 h-3.5 w-3.5" /> Refresh
        </Button>
      </div>

      {endpoints.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          No webhooks yet. Add an endpoint to receive workflow results.
        </div>
      ) : (
        <ul className="space-y-2">
          {endpoints.map((endpoint) => (
            <li key={endpoint.id} className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-sm">{endpoint.url}</p>
                <p className="text-xs text-muted-foreground">{endpoint.event}</p>
              </div>
              <Button variant="ghost" size="icon" aria-label={`Remove ${endpoint.url}`} onClick={() => void removeEndpoint(endpoint.id)}>
                <Trash2 className="h-4 w-4 text-muted-foreground" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div>
        <h3 className="text-sm font-semibold">Delivery log</h3>
        {deliveries.length === 0 ? (
          <p className="mt-2 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            No deliveries yet.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {deliveries.map((delivery) => (
              <li key={delivery.id} className="rounded-xl border bg-card p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={delivery.status === "delivered" ? "secondary" : "destructive"}>
                    {delivery.status}
                  </Badge>
                  <span className="font-medium">{delivery.event}</span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(delivery.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="mt-1 truncate font-mono text-xs text-muted-foreground">{delivery.url}</p>
                {delivery.error ? (
                  <p className="mt-1 flex items-center gap-1 text-xs text-destructive">
                    <AlertTriangle className="h-3 w-3" /> {delivery.error}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
