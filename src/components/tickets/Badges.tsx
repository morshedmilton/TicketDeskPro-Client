import { cn } from "@/lib/utils";
import type { SlaSummary, TicketPriority, TicketStatus } from "@/types";

/** §1.5 single source of truth — text + tint, never color-only. */
const STATUS_STYLES: Record<TicketStatus, string> = {
  Open: "bg-info-soft text-info-fg",
  InProgress: "bg-neutral-soft text-neutral-fg",
  AwaitingCustomer: "bg-warning-soft text-warning-fg",
  CustomerReplied: "bg-primary-strong text-white",
  Resolved: "bg-success-soft text-success-fg",
  Closed: "border border-border text-text-secondary",
  Reopened: "bg-destructive-soft text-destructive",
};

const PRIORITY_STYLES: Record<TicketPriority, string> = {
  Low: "bg-neutral-soft text-text-secondary",
  Medium: "bg-info-soft text-info-fg",
  High: "bg-warning-soft text-warning-fg",
  Urgent: "bg-destructive-soft text-destructive",
};

/** One display label for badges, filters and transition buttons. */
export function statusLabel(status: TicketStatus) {
  return status.replace(/([A-Z])/g, " $1").trim();
}

function badgeClass(style: string) {
  return cn("inline-flex h-5 items-center rounded-sm px-2 text-2xs font-semibold", style);
}

export function StatusBadge({ status }: { status: TicketStatus }) {
  return <span className={badgeClass(STATUS_STYLES[status])}>{statusLabel(status)}</span>;
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  return <span className={badgeClass(PRIORITY_STYLES[priority])}>{priority}</span>;
}

/**
 * SLA bar — §1.5 ramp: ok, warning (≤1h), breached, paused. No width animation.
 * The state is always in the text too, so fill colour is never the only cue.
 */
export function SlaBar({ sla, createdAt }: { sla?: SlaSummary | null; createdAt?: string }) {
  if (!sla) return null;

  const now = Date.now();
  const start = createdAt ? new Date(createdAt).getTime() : new Date(sla.firstResponseDeadline).getTime() - 3600_000;

  const state: "breached" | "warning" | "ok" | "paused" = sla.isFirstResponseBreached || sla.isResolutionBreached
    ? "breached"
    : sla.isPaused
      ? "paused"
      : new Date(sla.resolutionDeadline).getTime() - now < 3600_000
        ? "warning"
        : "ok";

  const label =
    state === "breached"
      ? "SLA breached"
      : state === "paused"
        ? "SLA paused (awaiting customer)"
        : state === "warning"
          ? "SLA due within 1h"
          : "Within SLA";

  const fill =
    state === "breached"
      ? "bg-sla-high"
      : state === "warning"
        ? "bg-sla-medium"
        : state === "paused"
          ? "bg-sla-urgent"
          : "bg-sla-low";

  const elapsed = Math.min(100, Math.max(0, ((now - start) / (new Date(sla.resolutionDeadline).getTime() - start)) * 100));

  return (
    <div className="space-y-1" aria-label={label}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-2xs font-semibold tabular-nums text-text-muted">{label}</span>
        <span className="text-2xs font-semibold tabular-nums text-text-muted">
          first response by{" "}
          {new Date(sla.firstResponseDeadline).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-divider" aria-hidden="true">
        <div className={cn("h-full rounded-full", fill)} style={{ width: `${elapsed}%` }} />
      </div>
      <div className="flex justify-between gap-2 text-2xs font-semibold tabular-nums text-text-muted">
        <span>Resolution by {new Date(sla.resolutionDeadline).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
        {sla.firstResponseAt && <span className="text-success-fg">First response sent</span>}
      </div>
    </div>
  );
}
