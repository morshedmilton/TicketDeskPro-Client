import { AlertCircle } from "lucide-react";

/** Map transport failures to user-facing copy (§7 voice); other messages pass through. */
function friendlyMessage(message: string) {
  return /cannot reach the api server|network error|failed to fetch/i.test(message)
    ? "Can't reach the server. Try again."
    : message;
}

/** Inline alert for failed queries/actions (§5.5 destructive tint, role=alert). */
export function InlineError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-md border border-destructive bg-destructive-soft px-3 py-2 text-xs text-destructive">
      <p className="flex items-start gap-2">
        <AlertCircle className="mt-px h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{friendlyMessage(message)}</span>
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 min-h-6 rounded-sm font-medium underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          Retry
        </button>
      )}
    </div>
  );
}

/** Static list skeleton (§4.1: surface-raised blocks, no shimmer). */
export function ListSkeleton({ rows = 4, label = "Loading…" }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-busy="true" className="space-y-2">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="h-11 rounded-md bg-surface-raised" aria-hidden="true" />
      ))}
    </div>
  );
}
