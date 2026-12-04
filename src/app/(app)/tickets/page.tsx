"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Inbox, Plus, Search, X } from "lucide-react";
import { PriorityBadge, StatusBadge, statusLabel } from "@/components/tickets/Badges";
import { InlineError, ListSkeleton } from "@/components/tickets/States";
import { selectClass } from "@/components/tickets/fields";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@/hooks/useQuery";
import { ticketsApi } from "@/lib/tickets";
import { Button, Card, Input, Label } from "@/lib/ui-helpers";
import { cn } from "@/lib/utils";
import type { TicketPriority, TicketStatus } from "@/types";

const STATUSES: TicketStatus[] = ["Open", "InProgress", "AwaitingCustomer", "CustomerReplied", "Resolved", "Closed", "Reopened"];
const PRIORITIES: TicketPriority[] = ["Low", "Medium", "High", "Urgent"];
const SORTS = [
  { value: "createdAt", label: "Newest" },
  { value: "updatedAt", label: "Recently updated" },
  { value: "priority", label: "Priority" },
];

export default function TicketsPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<TicketStatus | "">("");
  const [priority, setPriority] = useState<TicketPriority | "">("");
  const [sort, setSort] = useState("createdAt");
  const [cursors, setCursors] = useState<string[]>([]); // stack of visited pages
  const cursor = cursors[cursors.length - 1];
  const [version, setVersion] = useState(0);
  const { user } = useAuth();
  const isAgentLike = useMemo(
    () => (user?.roles ?? []).some((r) => r === "Agent" || r === "Admin" || r === "SuperAdmin"),
    [user?.roles],
  );

  // 300ms debounce — one request per pause, not per keystroke (L7).
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Real-time: any SignalR notification refetches the list (US-7.02).
  useEffect(() => {
    const listener = () => setVersion((v) => v + 1);
    window.addEventListener("tdp-toast", listener);
    return () => window.removeEventListener("tdp-toast", listener);
  }, []);

  const { data, error, isLoading, refetch } = useQuery(
    () =>
      ticketsApi.list({
        search: debouncedSearch,
        status: status || undefined,
        priority: priority || undefined,
        sort,
        cursor,
        // "My Tickets" means mine: assigned for agents, submitted for customers (M1).
        assignedTo: isAgentLike ? user?.id : undefined,
      }),
    [debouncedSearch, status, priority, sort, cursor, version, isAgentLike, user?.id],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text">My Tickets</h1>
          <p className="text-sm text-text-muted">
            {isAgentLike ? "Tickets assigned to you." : "Every request you've submitted."}
          </p>
        </div>
        <Button variant="action" onClick={() => router.push("/tickets/new")}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Ticket
        </Button>
      </div>

      <Card className="p-5">
        <div className="grid gap-4 md:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="search">Search</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" aria-hidden="true" />
              <Input id="search" placeholder="Title or TKT number" className="pl-9 pr-9" value={search} onChange={(e) => { setSearch(e.target.value); setCursors([]); }} />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => { setSearch(""); setCursors([]); }}
                  className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-sm text-text-secondary hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="status">Status</Label>
            <select id="status" value={status} onChange={(e) => { setStatus(e.target.value as TicketStatus | ""); setCursors([]); }}
              className={selectClass}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="priority">Priority</Label>
            <select id="priority" value={priority} onChange={(e) => { setPriority(e.target.value as TicketPriority | ""); setCursors([]); }}
              className={selectClass}>
              <option value="">All priorities</option>
              {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sort">Sort by</Label>
            <select id="sort" value={sort} onChange={(e) => { setSort(e.target.value); setCursors([]); }}
              className={selectClass}>
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
        </div>
      </Card>

      {error ? (
        <InlineError message={error} onRetry={refetch} />
      ) : isLoading ? (
        <ListSkeleton label="Loading tickets…" />
      ) : !data || data.items.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 p-8 text-center">
          <Inbox className="h-6 w-6 text-border" aria-hidden="true" />
          <p className="text-md font-semibold text-text">
            {isAgentLike ? "No assigned tickets match." : "No tickets match."}
          </p>
          <p className="text-sm text-text-muted">
            {isAgentLike ? "Adjust the filters, or pick up an open ticket from the queue." : "Adjust the filters, or submit a new request."}
          </p>
          <Button variant="secondary" onClick={() => router.push(isAgentLike ? "/tickets/queue" : "/tickets/new")}>
            {isAgentLike ? "Open the agent queue" : "Create the first ticket"}
          </Button>
        </Card>
      ) : (
        <Card className="settle divide-y divide-divider p-0">
          <ul>
            {data.items.map((ticket) => (
              <li key={ticket.id}>
                <Link
                  href={`/tickets/${ticket.id}`}
                  className={cn("flex min-h-11 flex-wrap items-center gap-3 px-4 py-2 transition-colors duration-(--motion-hover) hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus")}
                >
                  <span className="w-24 shrink-0 font-mono text-xs leading-5 tabular-nums text-text-muted">{ticket.ticketNumber}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-text">{ticket.title}</span>
                  <span className="sr-only">Status: </span><StatusBadge status={ticket.status} />
                  <span className="sr-only">Priority: </span><PriorityBadge priority={ticket.priority} />
                  <span className="hidden w-32 truncate text-right text-xs tabular-nums text-text-muted sm:block">
                    <span className="sr-only">Created </span>{new Date(ticket.createdAt).toLocaleDateString()}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {data && (data.hasMore || cursors.length > 0) && (
        <div className="flex justify-between">
          <Button variant="ghost" size="sm" className="text-primary-strong hover:text-primary-strong disabled:text-text-muted" disabled={cursors.length === 0} onClick={() => setCursors((c) => c.slice(0, -1))}>
            Previous
          </Button>
          <Button variant="ghost" size="sm" className="text-primary-strong hover:text-primary-strong disabled:text-text-muted" disabled={!data.hasMore || !data.nextCursor} onClick={() => setCursors((c) => [...c, data.nextCursor!])}>
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
