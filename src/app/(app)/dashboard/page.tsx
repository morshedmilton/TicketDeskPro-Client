"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Plus, Ticket } from "lucide-react";
import {
  AgentLeaderboard,
  CategoryPieChart,
  PriorityBarChart,
  TrendLineChart,
} from "@/components/charts/DashboardCharts";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@/hooks/useQuery";
import { dashboardApi } from "@/lib/admin";
import { ticketsApi } from "@/lib/tickets";
import { Button, Card, CardDescription, CardTitle } from "@/lib/ui-helpers";

function StatCard({ label, value, highlight }: { label: string; value: string | number; highlight?: boolean }) {
  return (
    <Card className={highlight ? "min-w-0 border-l-2 border-l-primary-strong" : "min-w-0"}>
      <p className="text-2xs font-semibold text-text-muted">{label}</p>
      <p className="mt-2 text-xl font-semibold tabular-nums text-text">{value}</p>
    </Card>
  );
}

/** Static skeleton (§4.1: no shimmer) with an aria-busy status. */
function ChartSkeleton({ className = "h-56" }: { className?: string }) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">Loading chart</span>
      <div className="h-full w-full rounded-sm bg-surface-raised" aria-hidden="true" />
    </div>
  );
}

function QueryError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-md border border-destructive bg-destructive-soft px-3 py-2 text-xs text-destructive">
      <p className="flex items-start gap-2">
        <AlertCircle className="mt-px h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-1 min-h-6 rounded-sm font-medium underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        Retry
      </button>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const isAgentLike = useMemo(
    () => (user?.roles ?? []).some((r) => r === "Agent" || r === "Admin" || r === "SuperAdmin"),
    [user?.roles],
  );
  const [version, setVersion] = useState(0);

  // Real-time: numbers refresh when anything changes anywhere (US-8.01).
  useEffect(() => {
    const listener = () => setVersion((v) => v + 1);
    window.addEventListener("tdp-toast", listener);
    return () => window.removeEventListener("tdp-toast", listener);
  }, []);

  // Customers lack dashboard.view — never fire admin endpoints on their behalf (H1).
  const { data: kpis, error: kpisError, refetch: refetchKpis } = useQuery(
    () => (isAgentLike ? dashboardApi.kpis() : Promise.resolve(null)),
    [isAgentLike, version],
  );
  const { data: trends, error: trendsError, refetch: refetchTrends } = useQuery(
    () => (isAgentLike ? dashboardApi.trends(30) : Promise.resolve(null)),
    [isAgentLike, version],
  );
  const { data: categoryPoints, error: categoryError, refetch: refetchCategories } = useQuery(
    () => (isAgentLike ? dashboardApi.categories() : Promise.resolve(null)),
    [isAgentLike, version],
  );
  const { data: agentPerf, error: agentError, refetch: refetchAgents } = useQuery(
    () => (isAgentLike ? dashboardApi.agents() : Promise.resolve(null)),
    [isAgentLike, version],
  );
  // "My" numbers are always scoped to the signed-in user (assigned tickets; own tickets for customers).
  const { data: myTickets, error: myTicketsError, refetch: refetchMyTickets } = useQuery(
    () => ticketsApi.list({ limit: 100, assignedTo: isAgentLike ? user?.id : undefined }),
    [isAgentLike, user?.id, version],
  );

  const items = myTickets?.items ?? [];
  const myOpen = items.filter((t) => !["Resolved", "Closed"].includes(t.status)).length;
  const resolvedByMe = items.filter((t) => t.status === "Resolved" || t.status === "Closed").length;
  const awaitingReplies = items.filter((t) => t.status === "AwaitingCustomer").length;
  const statsError = myTicketsError ?? kpisError;

  const retryStats = () => {
    refetchMyTickets();
    if (isAgentLike) refetchKpis();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text">Welcome back, {user?.firstName ?? "there"}</h1>
          <p className="text-sm text-text-muted">
            {isAgentLike ? "The desk at a glance — updates live as tickets change." : "Your requests at a glance."}
          </p>
        </div>
        <Button variant="action" onClick={() => router.push("/tickets/new")}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Ticket
        </Button>
      </div>

      {statsError && <QueryError message={statsError} onRetry={retryStats} />}

      {/* personal strip — every role sees their own open count */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="My open tickets" value={myTickets ? myOpen : "—"} highlight />
        {isAgentLike ? (
          <>
            <StatCard label="Open across the desk" value={kpis ? kpis.openByPriority.total : "—"} />
            <StatCard label="SLA compliance (7d)" value={kpis ? `${kpis.slaComplianceRate7Days}%` : "—"} />
          </>
        ) : (
          <>
            <StatCard label="Resolved by me" value={myTickets ? resolvedByMe : "—"} />
            <StatCard label="Awaiting replies" value={myTickets ? awaitingReplies : "—"} />
          </>
        )}
      </div>

      {isAgentLike ? (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="min-w-0">
              <CardTitle>Open tickets by priority</CardTitle>
              <CardDescription>Current backlog — ticket count, live</CardDescription>
              {kpisError ? (
                <QueryError message={kpisError} onRetry={refetchKpis} />
              ) : kpis ? (
                <PriorityBarChart data={kpis.openByPriority} />
              ) : (
                <ChartSkeleton />
              )}
            </Card>
            <Card className="min-w-0">
              <CardTitle>Created vs resolved</CardTitle>
              <CardDescription>Ticket counts per day, last 30 days</CardDescription>
              {trendsError ? (
                <QueryError message={trendsError} onRetry={refetchTrends} />
              ) : trends ? (
                <TrendLineChart data={trends} />
              ) : (
                <ChartSkeleton />
              )}
            </Card>
            <Card className="min-w-0">
              <CardTitle>Where tickets come from</CardTitle>
              <CardDescription>Distribution of ticket counts by category</CardDescription>
              {categoryError ? (
                <QueryError message={categoryError} onRetry={refetchCategories} />
              ) : categoryPoints ? (
                <CategoryPieChart data={categoryPoints} />
              ) : (
                <ChartSkeleton className="h-64" />
              )}
            </Card>
            <Card className="min-w-0">
              <CardTitle>Agent leaderboard</CardTitle>
              <CardDescription>Resolved ticket count, last 30 days</CardDescription>
              {agentError ? (
                <QueryError message={agentError} onRetry={refetchAgents} />
              ) : agentPerf ? (
                <AgentLeaderboard data={agentPerf} />
              ) : (
                <ChartSkeleton />
              )}
            </Card>
          </div>
          <Link href="/tickets/queue" className="inline-flex min-h-6 items-center gap-1 rounded-sm text-sm font-medium text-primary-strong hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
            Open the agent queue <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </>
      ) : (
        <Card className="flex flex-col items-center gap-3 p-8 text-center">
          <Ticket className="h-6 w-6 text-border" aria-hidden="true" />
          <CardTitle>Need a hand?</CardTitle>
          <CardDescription>Submit a request and an agent will pick it up — you&apos;ll get email updates at every step.</CardDescription>
          <Button variant="secondary" onClick={() => router.push("/tickets/new")}>Submit a request</Button>
        </Card>
      )}
    </div>
  );
}
