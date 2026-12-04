"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useQuery } from "@/hooks/useQuery";
import { auditApi } from "@/lib/admin";
import { InlineError, ListSkeleton } from "@/components/tickets/States";
import { selectClass } from "@/components/tickets/fields";
import { Button, Card, Input, Label } from "@/lib/ui-helpers";

export default function AuditLogsPage() {
  const [filters, setFilters] = useState({ entityType: "", action: "", from: "", to: "" });
  const [expanded, setExpanded] = useState<string | null>(null);
  const [cursors, setCursors] = useState<string[]>([]);
  const cursor = cursors[cursors.length - 1];

  const { data, error, isLoading, refetch } = useQuery(
    () =>
      auditApi.list({
        entityType: filters.entityType || undefined,
        action: filters.action || undefined,
        from: filters.from ? new Date(filters.from).toISOString() : undefined,
        to: filters.to ? new Date(filters.to).toISOString() : undefined,
        limit: 25,
        cursor,
      }),
    [filters, cursor],
  );

  const ACTION_STYLES: Record<string, string> = {
    Create: "bg-success-soft text-success-fg",
    Update: "bg-info-soft text-info-fg",
    Delete: "bg-destructive-soft text-destructive",
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-text">Audit Logs</h1>
        <p className="text-sm text-text-muted">Immutable record of every change. Expand a row to see the before/after snapshot.</p>
      </div>

      <Card className="grid gap-4 p-5 md:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor="entityType">Entity</Label>
          <select id="entityType" value={filters.entityType} onChange={(e) => { setFilters({ ...filters, entityType: e.target.value }); setCursors([]); }}
            className={selectClass}>
            <option value="">All</option>
            {["Ticket", "TicketStatusHistory", "User", "Category", "Tag", "Role", "SlaPolicy"].map((entity) => (
              <option key={entity} value={entity}>{entity}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="action">Action</Label>
          <select id="action" value={filters.action} onChange={(e) => { setFilters({ ...filters, action: e.target.value }); setCursors([]); }}
            className={selectClass}>
            <option value="">All</option>
            <option value="Create">Create</option>
            <option value="Update">Update</option>
            <option value="Delete">Delete</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="from">From</Label>
          <Input id="from" type="date" value={filters.from} onChange={(e) => { setFilters({ ...filters, from: e.target.value }); setCursors([]); }} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="to">To</Label>
          <Input id="to" type="date" value={filters.to} onChange={(e) => { setFilters({ ...filters, to: e.target.value }); setCursors([]); }} />
        </div>
      </Card>

      {error ? (
        <InlineError message={error} onRetry={refetch} />
      ) : isLoading ? (
        <ListSkeleton rows={5} label="Loading audit entries…" />
      ) : (
      <Card className="settle divide-y divide-divider p-0">
        <ul>
          {(data?.items ?? []).map((row) => (
            <li key={row.id}>
              <button
                type="button"
                className="flex min-h-11 w-full cursor-pointer items-center gap-3 px-4 py-2 text-left transition-colors duration-(--motion-hover) hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                onClick={() => setExpanded(expanded === row.id ? null : row.id)}
                aria-expanded={expanded === row.id}
              >
                {expanded === row.id
                  ? <ChevronDown className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
                  : <ChevronRight className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />}
                <span className="sr-only">Action: </span><span className={`inline-flex h-5 shrink-0 items-center rounded-sm px-2 text-2xs font-semibold ${ACTION_STYLES[row.action] ?? "bg-neutral-soft text-neutral-fg"}`}>{row.action}</span>
                <span className="hidden w-36 shrink-0 text-sm font-medium text-text sm:block"><span className="sr-only">Entity: </span>{row.entityType}</span>
                <span className="min-w-0 flex-1 truncate font-mono text-xs leading-5 tabular-nums text-text-muted">{row.entityId}</span>
                <span className="hidden shrink-0 text-xs text-text-secondary sm:block"><span className="sr-only">User: </span>{row.userName ?? "system"}</span>
                <span className="hidden w-40 shrink-0 text-right text-xs tabular-nums text-text-muted sm:block"><span className="sr-only">Time: </span>{new Date(row.timestamp).toLocaleString()}</span>
              </button>
              {expanded === row.id && (
                <div className="grid gap-3 border-t border-divider bg-surface px-4 py-3 md:grid-cols-2">
                  <div>
                    <p className="mb-1 text-2xs font-semibold text-neutral-fg">Before</p>
                    <pre className="max-h-64 overflow-auto rounded-md border border-border bg-surface-raised p-3 font-mono text-xs leading-5 text-neutral-fg">{row.beforeJson ?? "—"}</pre>
                  </div>
                  <div>
                    <p className="mb-1 text-2xs font-semibold text-neutral-fg">After</p>
                    <pre className="max-h-64 overflow-auto rounded-md border border-border bg-surface-raised p-3 font-mono text-xs leading-5 text-neutral-fg">{row.afterJson ?? "—"}</pre>
                  </div>
                </div>
              )}
            </li>
          ))}
          {(data?.items ?? []).length === 0 && (
            <li className="py-10 text-center text-sm text-text-muted">No audit entries match these filters.</li>
          )}
        </ul>
      </Card>
      )}

      {data && (data.hasMore || cursors.length > 0) && (
        <div className="flex justify-between">
          <Button variant="ghost" size="sm" className="text-primary-strong hover:text-primary-strong disabled:text-text-muted" disabled={cursors.length === 0} onClick={() => setCursors((c) => c.slice(0, -1))}>Previous</Button>
          <Button variant="ghost" size="sm" className="text-primary-strong hover:text-primary-strong disabled:text-text-muted" disabled={!data.hasMore || !data.nextCursor} onClick={() => setCursors((c) => [...c, data.nextCursor!])}>Next</Button>
        </div>
      )}
    </div>
  );
}
