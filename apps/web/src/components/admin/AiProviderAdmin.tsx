"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  KeyRound,
  Pencil,
  Plug,
  Plus,
  RefreshCw,
  Server,
  Trash2,
  XCircle,
  Zap,
} from "lucide-react";
import { Alert, Badge, Button, Card, Checkbox, Input, Select, Table, cn } from "@/lib/ui";
import { useAuth } from "@/lib/auth-context";
import {
  aiAdminService,
  type AiAdminOverview,
  type AiGatewaySettings,
  type AiProviderAdmin,
  type AiProviderInput,
  type AiRequestRow,
} from "@/lib/ai-services";

// Admin panel for the centralized AI gateway. It talks only to this project's
// backend; provider keys are write-only and come back masked.

const STATUS_LABEL: Record<AiProviderAdmin["status"], string> = {
  connected: "Connected",
  untested: "Not tested",
  error: "Test failed",
  missing_key: "Key missing",
  disabled: "Disabled",
};

const STATUS_CLASS: Record<AiProviderAdmin["status"], string> = {
  connected: "bg-green-100 text-green-800",
  untested: "bg-amber-100 text-amber-800",
  error: "bg-red-100 text-red-700",
  missing_key: "bg-red-100 text-red-700",
  disabled: "bg-grey text-charcoal",
};

interface FormState {
  id?: string;
  name: string;
  protocol: "openai" | "pollinations";
  baseUrl: string;
  apiKey: string;
  defaultModel: string;
  image: boolean;
  text: boolean;
  enabled: boolean;
  costTier: "free" | "paid";
  requiresKey: boolean;
  priority: number;
  quotaNote: string;
}

const EMPTY_FORM: FormState = {
  name: "",
  protocol: "openai",
  baseUrl: "",
  apiKey: "",
  defaultModel: "",
  image: true,
  text: true,
  enabled: true,
  costTier: "free",
  requiresKey: true,
  priority: 50,
  quotaNote: "",
};

export function AiProviderAdmin() {
  const { token, user } = useAuth();
  const [overview, setOverview] = useState<AiAdminOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [showLogs, setShowLogs] = useState(true);
  const [savedSettings, setSavedSettings] = useState<AiGatewaySettings | null>(null);

  const isAdmin = user?.role === "SUPER_ADMIN";

  const load = useCallback(async () => {
    if (!token || !isAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const data = await aiAdminService.overview(token);
      setOverview(data);
      setSavedSettings(data.stats.settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load AI providers.");
    } finally {
      setLoading(false);
    }
  }, [token, isAdmin]);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = overview?.stats;
  const providers = overview?.providers ?? [];

  const run = async (id: string, action: () => Promise<unknown>, successMessage: string) => {
    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      await action();
      setNotice(successMessage);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The action failed.");
    } finally {
      setBusyId(null);
    }
  };

  const startEdit = (provider: AiProviderAdmin) => {
    setForm({
      id: provider.id,
      name: provider.name,
      protocol: provider.protocol,
      baseUrl: provider.baseUrl,
      apiKey: "",
      defaultModel: provider.defaultModel,
      image: provider.capabilities.includes("image"),
      text: provider.capabilities.includes("text"),
      enabled: provider.enabled,
      costTier: provider.costTier,
      requiresKey: provider.requiresKey,
      priority: provider.priority,
      quotaNote: provider.quotaNote ?? "",
    });
    setShowForm(true);
    setNotice(null);
    setError(null);
  };

  const submitForm = async () => {
    if (!token) return;
    setSaving(true);
    setError(null);
    setNotice(null);

    const capabilities: Array<"image" | "text"> = [];
    if (form.image) capabilities.push("image");
    if (form.text) capabilities.push("text");

    const payload: AiProviderInput = {
      name: form.name.trim(),
      protocol: form.protocol,
      baseUrl: form.baseUrl.trim(),
      defaultModel: form.defaultModel.trim(),
      capabilities,
      enabled: form.enabled,
      costTier: form.costTier,
      requiresKey: form.requiresKey,
      priority: Number(form.priority) || 50,
      quotaNote: form.quotaNote.trim() || undefined,
      ...(form.apiKey.trim() ? { apiKey: form.apiKey.trim() } : {}),
    };

    try {
      if (form.id) {
        await aiAdminService.updateProvider(token, form.id, payload);
        setNotice("Provider updated. Run Test connection to confirm it still works.");
      } else {
        await aiAdminService.createProvider(token, payload);
        setNotice("Provider added. Run Test connection before relying on it.");
      }
      setForm(EMPTY_FORM);
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the provider.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">AI Providers</h1>
          <p className="mt-1 max-w-2xl text-sm text-steel">
            Jersey and pattern artwork is drawn by the local kit engine, so it works without a
            provider. Providers serve the design assistant, prompt-to-design and connection tests:
            add any OpenAI-compatible endpoint, test it, then choose which capability it serves.
            Keys are encrypted on the server and never returned to the browser.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" leftIcon={<RefreshCw size={14} />} onClick={() => void load()} isLoading={loading}>
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus size={14} />}
            onClick={() => {
              setForm(EMPTY_FORM);
              setShowForm((v) => !v);
            }}
          >
            Add provider
          </Button>
        </div>
      </div>

      {!isAdmin && (
        <Alert variant="warning" title="Administrator sign-in required">
          Sign in as <span className="font-semibold">admin@spized.in</span> to manage AI providers.{" "}
          <a href="/account" className="font-semibold underline underline-offset-2">
            Go to sign in
          </a>
        </Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}
      {notice && <Alert variant="success">{notice}</Alert>}

      {isAdmin && stats && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={<Server size={18} />} label="Total providers" value={String(stats.providers.total)} note={`${stats.providers.enabled} enabled`} />
          <StatCard icon={<CheckCircle2 size={18} />} label="Connected" value={String(stats.providers.connected)} note="Verified by a real test" />
          <StatCard icon={<XCircle size={18} />} label="Needs attention" value={String(stats.providers.disconnected)} note="Untested, failing or missing a key" />
          <StatCard icon={<KeyRound size={18} />} label="Active models" value={String(stats.providers.activeModels)} note={`${stats.providers.free} free · ${stats.providers.paid} paid`} />
          <StatCard icon={<Activity size={18} />} label="Requests (24h)" value={String(stats.usage.requests24h)} note={`${stats.usage.successRate}% success`} />
          <StatCard icon={<Zap size={18} />} label="Avg response" value={`${stats.usage.avgLatencyMs} ms`} note={`${stats.usage.errors24h} error(s) in 24h`} />
          <StatCard icon={<Plug size={18} />} label="Free vs paid" value={`${stats.usage.freeRequests} / ${stats.usage.paidRequests}`} note="Requests in the last 24h" />
          <StatCard icon={<AlertTriangle size={18} />} label="Estimated cost (24h)" value={`$${stats.usage.estimatedCostUsd24h.toFixed(4)}`} note="From provider price hints" />
        </div>
      )}

      {isAdmin && showForm && (
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy">{form.id ? "Edit provider" : "Add a provider"}</h2>
            <button onClick={() => setShowForm(false)} className="text-xs text-steel hover:text-navy">
              Close
            </button>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input
              label="Provider name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Freebuff2API, Together AI, my local gateway"
            />
            <Select
              label="Category / adapter"
              value={form.protocol}
              onChange={(e) => setForm({ ...form, protocol: e.target.value as FormState["protocol"] })}
              options={[
                { value: "openai", label: "OpenAI-compatible (text and/or image)" },
                { value: "pollinations", label: "Pollinations (keyless image only)" },
              ]}
            />
            <Input
              label="API endpoint"
              value={form.baseUrl}
              onChange={(e) => setForm({ ...form, baseUrl: e.target.value })}
              placeholder={form.protocol === "pollinations" ? "https://image.pollinations.ai" : "https://api.example.com/v1"}
            />
            <Input
              label="API key"
              type="password"
              value={form.apiKey}
              onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
              placeholder={form.id ? "Leave blank to keep the stored key" : "Paste the provider key"}
              hint="Stored encrypted on the server. Never shown again after saving."
            />
            <Input
              label="Default model"
              value={form.defaultModel}
              onChange={(e) => setForm({ ...form, defaultModel: e.target.value })}
              placeholder="gpt-image-2, flux, gpt-4o-mini…"
            />
            <Input
              label="Priority (lower is tried first)"
              type="number"
              value={String(form.priority)}
              onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}
            />
            <div className="sm:col-span-2 grid gap-3 sm:grid-cols-4">
              <Checkbox
                label="Image generation"
                checked={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.checked })}
              />
              <Checkbox
                label="Text generation"
                checked={form.text}
                onChange={(e) => setForm({ ...form, text: e.target.checked })}
              />
              <Checkbox
                label="Requires an API key"
                checked={form.requiresKey}
                onChange={(e) => setForm({ ...form, requiresKey: e.target.checked })}
              />
              <Checkbox
                label="Enabled"
                checked={form.enabled}
                onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
              />
            </div>
            <Select
              label="Cost tier"
              value={form.costTier}
              onChange={(e) => setForm({ ...form, costTier: e.target.value as FormState["costTier"] })}
              options={[
                { value: "free", label: "Free tier / no charge" },
                { value: "paid", label: "Paid — needs approval before failover" },
              ]}
            />
            <Input
              label="Quota note"
              value={form.quotaNote}
              onChange={(e) => setForm({ ...form, quotaNote: e.target.value })}
              placeholder="e.g. 20 images per day on the free plan"
            />
          </div>
          <div className="mt-4 flex items-center gap-2">
            <Button variant="primary" size="sm" onClick={() => void submitForm()} isLoading={saving} disabled={!form.name.trim() || !form.baseUrl.trim()}>
              {form.id ? "Save changes" : "Add provider"}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => { setForm(EMPTY_FORM); setShowForm(false); }}>
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {isAdmin && (
        <Card className="p-0 overflow-hidden">
          <Table>
            <Table.Header className="grid grid-cols-12 gap-2">
              <span className="col-span-3">Provider</span>
              <span className="col-span-2">Capabilities</span>
              <span className="col-span-2">Status</span>
              <span className="col-span-2">Key</span>
              <span className="col-span-3 text-right">Actions</span>
            </Table.Header>
            {providers.map((provider) => (
              <Table.Row key={provider.id} className="grid grid-cols-12 items-center gap-2 text-sm">
                <Table.Cell className="col-span-3">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-charcoal">{provider.name}</span>
                    <Badge variant={provider.costTier === "free" ? "lime" : "outline"} className="text-[10px]">
                      {provider.costTier === "free" ? "Free" : "Paid"}
                    </Badge>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-steel" title={provider.baseUrl}>
                    {provider.baseUrl || "No endpoint configured"}
                  </p>
                  <p className="text-[11px] text-steel">
                    {provider.defaultModel || "default model unset"} · priority {provider.priority}
                    {provider.isPrimary.image ? " · primary image" : ""}
                    {provider.isPrimary.text ? " · primary text" : ""}
                  </p>
                </Table.Cell>
                <Table.Cell className="col-span-2">
                  <div className="flex flex-wrap gap-1">
                    {provider.capabilities.map((capability) => (
                      <Badge key={capability} variant="grey" className="text-[10px]">
                        {capability === "image" ? "Image" : "Text"}
                      </Badge>
                    ))}
                  </div>
                  <p className="mt-1 text-[11px] text-steel">{provider.models.length} model(s)</p>
                </Table.Cell>
                <Table.Cell className="col-span-2">
                  <Badge variant="outline" className={cn("text-[10px]", STATUS_CLASS[provider.status])}>
                    {STATUS_LABEL[provider.status]}
                  </Badge>
                  {provider.lastTestedAt && (
                    <p className="mt-1 text-[11px] text-steel">
                      {new Date(provider.lastTestedAt).toLocaleString("en-IN")}
                      {provider.lastLatencyMs ? ` · ${provider.lastLatencyMs} ms` : ""}
                    </p>
                  )}
                </Table.Cell>
                <Table.Cell className="col-span-2">
                  <p className="font-mono text-[11px] text-charcoal">{provider.keyMask ?? (provider.requiresKey ? "not set" : "not required")}</p>
                  <p className="mt-1 text-[11px] text-steel">{provider.enabled ? "Enabled" : "Disabled"}</p>
                </Table.Cell>
                <Table.Cell className="col-span-3">
                  <div className="flex flex-wrap items-center justify-end gap-1">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="px-2 py-1"
                      isLoading={busyId === provider.id}
                      onClick={() =>
                        void run(
                          provider.id,
                          async () => {
                            const result = await aiAdminService.testProvider(token as string, provider.id);
                            if (!result.ok) throw new Error(result.message);
                            setNotice(result.message);
                          },
                          "Connection test passed."
                        )
                      }
                    >
                      Test
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="px-2 py-1"
                      onClick={() =>
                        void run(
                          provider.id,
                          () => aiAdminService.setEnabled(token as string, provider.id, !provider.enabled),
                          provider.enabled ? "Provider disabled." : "Provider enabled."
                        )
                      }
                    >
                      {provider.enabled ? "Disable" : "Enable"}
                    </Button>
                    {provider.capabilities.includes("image") && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="px-2 py-1"
                        onClick={() =>
                          void run(
                            provider.id,
                            () => aiAdminService.setPrimary(token as string, provider.id, "image"),
                            "Primary image provider updated."
                          )
                        }
                      >
                        Primary
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" className="p-1" onClick={() => startEdit(provider)} title="Edit">
                      <Pencil size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="p-1 text-red-600"
                      title="Delete"
                      onClick={() =>
                        void run(provider.id, () => aiAdminService.deleteProvider(token as string, provider.id), "Provider deleted.")
                      }
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                  {provider.lastTestMessage && (
                    <p className="mt-1 text-right text-[11px] text-steel">{provider.lastTestMessage}</p>
                  )}
                </Table.Cell>
              </Table.Row>
            ))}
            {providers.length === 0 && (
              <div className="px-4 py-10 text-center text-sm text-steel">
                No providers yet. Add one above, then test the connection.
              </div>
            )}
          </Table>
        </Card>
      )}

      {isAdmin && savedSettings && token && (
        <FailoverSettings token={token} settings={savedSettings} onSaved={setSavedSettings} onRefresh={load} />
      )}

      {isAdmin && overview && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-navy">Free-tier quotas</h2>
              <Badge variant="outline" className="text-[10px]">Provider supplied</Badge>
            </div>
            <div className="mt-3 space-y-2 text-sm">
              {stats?.quota.map((row) => (
                <div key={row.providerId} className="rounded-xl bg-grey/5 px-3 py-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-charcoal">{row.providerName}</span>
                    <Badge variant={row.costTier === "free" ? "lime" : "outline"} className="text-[10px]">
                      {row.costTier}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-steel">{row.note}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-base font-semibold text-navy">Response time by provider (24h)</h2>
            <div className="mt-3 space-y-2 text-sm">
              {stats?.perProvider.map((row) => (
                <div key={row.providerId} className="flex items-center justify-between rounded-xl bg-grey/5 px-3 py-2">
                  <div>
                    <p className="font-medium text-charcoal">{row.providerName}</p>
                    <p className="text-xs text-steel">
                      {row.requests} request(s){row.errors ? ` · ${row.errors} error(s)` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-navy">{row.avgLatencyMs} ms</p>
                    <p className="text-[11px] text-steel">${row.estimatedCostUsd.toFixed(4)} est.</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {isAdmin && overview && (
        <Card className="p-0 overflow-hidden">
          <button
            onClick={() => setShowLogs((v) => !v)}
            className="flex w-full items-center justify-between px-5 py-4 text-left"
          >
            <span className="text-base font-semibold text-navy">Request history & error logs</span>
            <span className="flex items-center gap-2 text-xs text-steel">
              {overview.requests.length} recent · {overview.errors.length} error(s)
              {showLogs ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </span>
          </button>
          {showLogs && (
            <div className="border-t border-grey/10">
              <Table>
                <Table.Header className="grid grid-cols-12 gap-2">
                  <span className="col-span-2">When</span>
                  <span className="col-span-2">Provider</span>
                  <span className="col-span-2">Feature</span>
                  <span className="col-span-2">Status</span>
                  <span className="col-span-1">Latency</span>
                  <span className="col-span-3">Detail</span>
                </Table.Header>
                {overview.requests.map((row) => (
                  <RequestRow key={row.id} row={row} />
                ))}
                {overview.requests.length === 0 && (
                  <div className="px-4 py-8 text-center text-sm text-steel">
                    No AI requests yet. Generate a design or run a connection test.
                  </div>
                )}
              </Table>
            </div>
          )}
        </Card>
      )}

      {isAdmin && overview && (
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy">Generated patterns</h2>
            <span className="text-xs text-steel">{overview.patterns.length} in the library</span>
          </div>
          {overview.patterns.length === 0 ? (
            <p className="mt-3 text-sm text-steel">
              Patterns created from the AI design page appear here and in the studio pattern picker.
            </p>
          ) : (
            <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {overview.patterns.map((pattern) => (
                <div key={pattern.id} className="rounded-xl border border-grey/40 overflow-hidden">
                  <img src={pattern.imageUrl} alt={pattern.name} className="aspect-square w-full object-cover bg-grey/10" />
                  <div className="p-2">
                    <p className="truncate text-xs font-medium text-charcoal">{pattern.name}</p>
                    <div className="mt-1 flex items-center justify-between">
                      <div className="flex gap-1">
                        {pattern.colours.map((colour) => (
                          <span key={colour} className="h-3 w-3 rounded-full border border-grey/40" style={{ backgroundColor: colour }} />
                        ))}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="p-1 text-red-600"
                        onClick={() =>
                          void run(pattern.id, () => aiAdminService.removePattern(token as string, pattern.id), "Pattern removed.")
                        }
                      >
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, note }: { icon: React.ReactNode; label: string; value: string; note: string }) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-steel">{label}</p>
          <p className="mt-1 text-2xl font-bold text-navy">{value}</p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy/10 text-navy">{icon}</div>
      </div>
      <p className="mt-2 text-xs text-steel">{note}</p>
    </Card>
  );
}

function RequestRow({ row }: { row: AiRequestRow }) {
  const time = useMemo(() => new Date(row.createdAt).toLocaleTimeString("en-IN"), [row.createdAt]);
  return (
    <Table.Row className="grid grid-cols-12 items-start gap-2 text-sm">
      <Table.Cell className="col-span-2 text-xs text-steel">{time}</Table.Cell>
      <Table.Cell className="col-span-2 text-xs text-charcoal">{row.providerName}</Table.Cell>
      <Table.Cell className="col-span-2 text-xs text-charcoal">
        {row.feature}
        <span className="block text-[11px] text-steel">{row.model}</span>
      </Table.Cell>
      <Table.Cell className="col-span-2">
        <Badge
          variant="outline"
          className={cn("text-[10px]", row.status === "success" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-700")}
        >
          {row.status}
          {row.errorType ? ` · ${row.errorType}` : ""}
        </Badge>
        <span className="mt-1 block text-[11px] text-steel">{row.costTier}</span>
      </Table.Cell>
      <Table.Cell className="col-span-1 text-xs text-steel">{row.latencyMs} ms</Table.Cell>
      <Table.Cell className="col-span-3 text-xs text-steel">
        {row.message ? <span className="line-clamp-2">{row.message}</span> : "—"}
      </Table.Cell>
    </Table.Row>
  );
}

function FailoverSettings({
  token,
  settings,
  onSaved,
  onRefresh,
}: {
  token: string;
  settings: AiGatewaySettings;
  onSaved: (settings: AiGatewaySettings) => void;
  onRefresh: () => Promise<void>;
}) {
  const [draft, setDraft] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => setDraft(settings), [settings]);

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const saved = await aiAdminService.updateSettings(token, {
        allowPaidFailover: draft.allowPaidFailover,
        maxAttempts: draft.maxAttempts,
        dailyImageLimit: draft.dailyImageLimit,
        dailyTextLimit: draft.dailyTextLimit,
      });
      onSaved(saved);
      setMessage("Settings saved.");
      await onRefresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-5">
      <h2 className="text-base font-semibold text-navy">Failover policy & usage limits</h2>
      <p className="mt-1 text-xs text-steel">
        When the primary provider fails, the gateway classifies the error and tries eligible backups,
        up to the attempt limit. Paid providers are only used as a fallback when the switch below is on.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Checkbox
            label="Allow paid failover"
            checked={draft.allowPaidFailover}
            onChange={(e) => setDraft({ ...draft, allowPaidFailover: e.target.checked })}
          />
          <p className="mt-1 text-[11px] text-steel">Off by default: no automatic spending.</p>
        </div>
        <Input
          label="Max provider attempts"
          type="number"
          value={String(draft.maxAttempts)}
          onChange={(e) => setDraft({ ...draft, maxAttempts: Number(e.target.value) })}
          hint="Primary + backups, 1–5."
        />
        <Input
          label="Daily images per user"
          type="number"
          value={String(draft.dailyImageLimit)}
          onChange={(e) => setDraft({ ...draft, dailyImageLimit: Number(e.target.value) })}
        />
        <Input
          label="Daily text requests per user"
          type="number"
          value={String(draft.dailyTextLimit)}
          onChange={(e) => setDraft({ ...draft, dailyTextLimit: Number(e.target.value) })}
        />
      </div>
      <div className="mt-4 flex items-center gap-3">
        <Button variant="primary" size="sm" onClick={() => void save()} isLoading={saving}>
          Save settings
        </Button>
        {message && <span className="text-xs text-steel">{message}</span>}
      </div>
    </Card>
  );
}
