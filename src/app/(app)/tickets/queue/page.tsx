"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Inbox } from "lucide-react";
import { PriorityBadge, StatusBadge } from "@/components/tickets/Badges";
import { InlineError, ListSkeleton } from "@/components/tickets/States";
import { useQuery } from "@/hooks/useQuery";
import { toApiError } from "@/lib/api";
import { ticketsApi } from "@/lib/tickets";
import { Button, Card } from "@/lib/ui-helpers";
import { useAuth } from "@/contexts/AuthContext";

/** Agent queue (US-6.03): claim the newest open tickets yourself. */
export default function QueuePage() {
  const router = useRouter();
  const { user } = useAuth();

  const [version, setVersion] = useState(0);
  const [actionError, setActionError] = useState<string | null>(null);

  // Real-time queue: new unclaimed tickets appear without a refresh (M4).
  useEffect(() => {
    const listener = () => setVersion((v) => v + 1);
    window.addEventListener("tdp-toast", listener);
    return () => window.removeEventListener("tdp-toast", listener);
  }, []);

  const { data, error, refetch, isLoading } = useQuery(
    () => ticketsApi.list({ status: "Open", sort: "createdAt", limit: 25 }),
    [version],
  );

  async function claim(ticketId: string, etag: string) {
    if (!user) return;
    setActionError(null);
    try {
      await ticketsApi.assign(ticketId, etag, user.id); // claim = assign self -> In Progress
      refetch();
    } catch (err) {
      setActionError(toApiError(err).message); // M5: no blocking alert()
    }
  }

  const unassigned = (data?.items ?? []).filter((t) => !t.assignedToId);
  const shownError = error ?? actionError;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Agent Queue</h1>
        <p className="text-sm text-text-muted">Unclaimed Open tickets — click Claim to take one (status moves to In Progress).</p>
      </div>

      {shownError ? (
        <InlineError message={shownError} onRetry={error ? refetch : undefined} />
      ) : isLoading ? (
        <ListSkeleton label="Loading queue…" />
      ) : unassigned.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 p-8 text-center">
          <Inbox className="h-6 w-6 text-border" aria-hidden="true" />
          <p className="text-md font-semibold text-text">Queue is empty — nice work.</p>
          <p className="text-sm text-text-muted">New unassigned tickets will appear here in real time.</p>
          <Button variant="secondary" onClick={() => router.push("/tickets")}>View all my tickets</Button>
        </Card>
      ) : (
        <Card className="settle divide-y divide-divider p-0">
          <ul>
            {unassigned.map((ticket) => (
              <li key={ticket.id} className="flex min-h-11 flex-wrap items-center gap-3 px-4 py-2">
                <Link
                  href={`/tickets/${ticket.id}`}
                  className="min-w-0 flex-1 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <span className="font-mono text-xs leading-5 tabular-nums text-text-muted">{ticket.ticketNumber}</span>
                  <p className="truncate text-sm font-medium text-text hover:underline">{ticket.title}</p>
                </Link>
                <span className="sr-only">Status: </span><StatusBadge status={ticket.status} />
                <span className="sr-only">Priority: </span><PriorityBadge priority={ticket.priority} />
                <Button variant="secondary" size="sm" className="pointer-coarse:h-11" onClick={() => void claim(ticket.id, ticket.etag)}>Claim</Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {unassigned.length > 0 && (
        <Button variant="outline" onClick={() => router.push("/tickets")}>View all my tickets</Button>
      )}
    </div>
  );
}
