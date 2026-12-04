"use client";

import { FormEvent, useState } from "react";
import { Loader2, Timer } from "lucide-react";
import { useQuery } from "@/hooks/useQuery";
import { toApiError } from "@/lib/api";
import { slaApi } from "@/lib/admin";
import { InlineError, ListSkeleton } from "@/components/tickets/States";
import { Button, Card, CardDescription, CardTitle, Input, Label } from "@/lib/ui-helpers";
import type { SlaPolicy } from "@/types";

const PRIORITY_ACCENT: Record<string, string> = {
  Low: "border-l-text-secondary",
  Medium: "border-l-info-fg",
  High: "border-l-warning-fg",
  Urgent: "border-l-destructive",
};

export default function SlaPoliciesPage() {
  const { data, error: loadError, isLoading, refetch } = useQuery(() => slaApi.list(), []);
  const [editing, setEditing] = useState<SlaPolicy | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await slaApi.update(editing.id, {
        name: String(form.get("name")),
        firstResponseMinutes: Number(form.get("firstResponseMinutes")),
        resolutionMinutes: Number(form.get("resolutionMinutes")),
        isActive: form.get("isActive") === "on",
      });
      refetch();
      setEditing(null);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  }

  const hours = (minutes: number) => (minutes >= 60 ? `${(minutes / 60).toFixed(minutes % 60 === 0 ? 0 : 1)}h` : `${minutes}m`);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-text">SLA Policies</h1>
        <p className="text-sm text-text-muted">Targets per priority — new tickets snapshot these at creation.</p>
      </div>

      {(loadError || error) && (
        <InlineError message={(loadError ?? error)!} onRetry={loadError ? refetch : undefined} />
      )}

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <ListSkeleton rows={2} label="Loading SLA policies…" />
          <ListSkeleton rows={2} label="Loading SLA policies…" />
        </div>
      ) : loadError ? null : (data ?? []).length === 0 ? (
        <Card className="p-8 text-center text-sm text-text-muted">No SLA policies are configured.</Card>
      ) : (
      <div className="settle grid gap-4 md:grid-cols-2">
        {(data ?? []).map((policy) => (
          <Card key={policy.id} className={`border-l-2 ${PRIORITY_ACCENT[policy.priority] ?? "border-l-border"}`}>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle>{policy.priority}</CardTitle>
                <CardDescription>{policy.name}{!policy.isActive && " · inactive"}</CardDescription>
              </div>
              <Button size="sm" variant="outline" onClick={() => setEditing(policy)}>Edit</Button>
            </div>
            <div className="mt-4 flex flex-wrap gap-6 text-sm">
              <span className="flex items-center gap-2 text-text-secondary"><Timer className="h-4 w-4 text-text-muted" aria-hidden="true" /> First response <span className="font-semibold tabular-nums text-text">{hours(policy.firstResponseMinutes)}</span></span>
              <span className="flex items-center gap-2 text-text-secondary"><Timer className="h-4 w-4 text-text-muted" aria-hidden="true" /> Resolution <span className="font-semibold tabular-nums text-text">{hours(policy.resolutionMinutes)}</span></span>
            </div>
          </Card>
        ))}
      </div>
      )}

      {editing && (
        <Card>
          <CardTitle>Edit {editing.priority} policy</CardTitle>
          <form key={editing.id} onSubmit={onSave} className="mt-4 grid gap-4 sm:grid-cols-3" aria-busy={busy}>
            <div className="space-y-1.5 sm:col-span-3">
              <Label htmlFor="name">Name <span className="text-destructive" aria-hidden="true">*</span></Label>
              <Input id="name" name="name" required defaultValue={editing.name} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="firstResponseMinutes">First response (minutes) <span className="text-destructive" aria-hidden="true">*</span></Label>
              <Input id="firstResponseMinutes" name="firstResponseMinutes" type="number" min={1} required defaultValue={editing.firstResponseMinutes} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="resolutionMinutes">Resolution (minutes) <span className="text-destructive" aria-hidden="true">*</span></Label>
              <Input id="resolutionMinutes" name="resolutionMinutes" type="number" min={1} required defaultValue={editing.resolutionMinutes} />
            </div>
            <label className="flex items-end gap-2 pb-2 text-sm font-medium text-text pointer-coarse:min-h-11">
              <input type="checkbox" name="isActive" defaultChecked={editing.isActive} className="h-4.5 w-4.5 rounded-sm border-border accent-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" />
              Active
            </label>
            <div className="flex justify-end gap-2 sm:col-span-3">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" variant="action" disabled={busy} aria-busy={busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Save policy
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
