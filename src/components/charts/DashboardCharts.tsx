"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AgentPerformance, CategoryPoint, TicketTrendPoint } from "@/types";

/** Palette follows DESIGN-CONTRACT §1.5 — never invent new colors.
 *  Bar/series fills use the dark -fg values (badge tints are 1.10:1 and invisible). */
const PRIORITY_COLORS = {
  Low: "#475569",    // --color-text-secondary
  Medium: "#1E40AF", // --color-info-fg
  High: "#92400E",   // --color-warning-fg
  Urgent: "#B91C1C", // --color-destructive
} as const;

// §5.4: fixed 6-color categorical palette, max 6 slices + "Other".
const CATEGORY_PALETTE = ["#1D4ED8", "#0F766E", "#B45309", "#B91C1C", "#5B6B80", "#BE185D"];
const CATEGORY_OTHER = "#334155"; // --color-neutral-fg; distinct by lightness from all six fills

function hashName(name: string) {
  return [...name].reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 0);
}

/** Name-keyed colours (never index % len): re-sorting the API response cannot
 *  recolour a category. Hash collisions take the next free hue in sorted-name
 *  order so the map is deterministic; rows are capped at 6, so this terminates. */
function categoryColors(names: string[]) {
  const colors = new Map<string, string>();
  const used = new Set<string>();
  for (const name of [...new Set(names)].filter((name) => name !== "Other").sort()) {
    let index = hashName(name) % CATEGORY_PALETTE.length;
    while (used.has(CATEGORY_PALETTE[index])) index = (index + 1) % CATEGORY_PALETTE.length;
    used.add(CATEGORY_PALETTE[index]);
    colors.set(name, CATEGORY_PALETTE[index]);
  }
  colors.set("Other", CATEGORY_OTHER);
  return colors;
}

const axisProps = {
  stroke: "#E2E8F0", // --color-divider (axis rule only)
  // Recharts fills tick text from `stroke` unless the tick props override it (§1.5: #5B6B80 12/16).
  tick: { fill: "#5B6B80", fontSize: 12, fontWeight: 600, style: { fontVariantNumeric: "tabular-nums" } },
  tickLine: false,
};

/** Unit label on the value axis (§6: units stated, no unlabeled axis). */
const countAxisLabel = {
  value: "Tickets",
  angle: -90,
  position: "insideLeft",
  style: { fill: "#5B6B80", fontSize: 12, fontWeight: 600 },
} as const;

/** §5.6 popover values on the chart tooltip: 14/20 text, r12, 1px #7C8BA1, 4px-grid padding. */
const tooltipProps = {
  isAnimationActive: false, // §5.4: no chart motion
  contentStyle: {
    backgroundColor: "#FFFFFF",
    border: "1px solid #7C8BA1",
    borderRadius: 12,
    padding: "8px 12px",
    fontSize: 14,
    lineHeight: "20px",
    color: "#1E293B",
  },
  labelStyle: { color: "#1E293B", fontWeight: 600 },
  itemStyle: { color: "#334155", paddingTop: 4, paddingBottom: 4 },
};

export function PriorityBarChart({ data }: { data: { low: number; medium: number; high: number; urgent: number } }) {
  const rows = [
    { name: "Low", count: data.low },
    { name: "Medium", count: data.medium },
    { name: "High", count: data.high },
    { name: "Urgent", count: data.urgent },
  ];
  if (data.low + data.medium + data.high + data.urgent === 0) {
    return <p className="py-12 text-center text-sm text-text-muted">No open tickets right now.</p>;
  }
  return (
    <>
      <div aria-label="Open tickets by priority" className="settle h-56" role="img">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} accessibilityLayer={false}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis dataKey="name" {...axisProps} />
            <YAxis allowDecimals={false} label={countAxisLabel} {...axisProps} />
            <Tooltip {...tooltipProps} cursor={{ fill: "#F1F5F9" }} />
            <Bar dataKey="count" name="Tickets" radius={[2, 2, 0, 0]} isAnimationActive={false}>
              {rows.map((row) => (
                <Cell key={row.name} fill={PRIORITY_COLORS[row.name as keyof typeof PRIORITY_COLORS]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      {/* Text equivalent for assistive tech (§5.4/H3). */}
      <div className="sr-only">
        <table>
          <caption>Open tickets by priority</caption>
          <thead>
            <tr><th scope="col">Priority</th><th scope="col">Tickets</th></tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name}><td>{row.name}</td><td>{row.count}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function TrendLineChart({ data }: { data: TicketTrendPoint[] }) {
  const rows = data.map((point) => ({
    ...point,
    day: new Date(point.day).toLocaleDateString([], { month: "short", day: "numeric" }),
  }));
  if (rows.length === 0) {
    return <p className="py-12 text-center text-sm text-text-muted">No trend data for the last 30 days.</p>;
  }
  return (
    <>
      <div aria-label="Tickets created versus resolved per day" className="settle h-56" role="img">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} accessibilityLayer={false}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis dataKey="day" {...axisProps} interval="preserveStartEnd" />
            <YAxis allowDecimals={false} label={countAxisLabel} {...axisProps} />
            <Tooltip {...tooltipProps} />
            <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
            <Line type="monotone" dataKey="created" name="Created" stroke="#1D4ED8" strokeWidth={2} dot={false} strokeDasharray="5 5" isAnimationActive={false} />
            <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#047857" strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="sr-only">
        <table>
          <caption>Tickets created and resolved per day, last 30 days</caption>
          <thead>
            <tr><th scope="col">Day</th><th scope="col">Created</th><th scope="col">Resolved</th></tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.day}><td>{row.day}</td><td>{row.created}</td><td>{row.resolved}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

interface SliceLabelProps {
  cx?: number;
  cy?: number;
  midAngle?: number;
  innerRadius?: number;
  outerRadius?: number;
  value?: number;
}

/** White value inside each slice: white is ≥5.02:1 on every palette fill.
 *  Category identity is repeated by the labelled legend under the chart. */
function renderSliceLabel({ cx, cy, midAngle, innerRadius, outerRadius, value }: SliceLabelProps) {
  if (cx === undefined || cy === undefined || midAngle === undefined || innerRadius === undefined || outerRadius === undefined) {
    return null;
  }
  const RAD = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RAD);
  const y = cy + radius * Math.sin(-midAngle * RAD);
  return (
    <text x={x} y={y} fill="#FFFFFF" textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={600}>
      {value}
    </text>
  );
}

export function CategoryPieChart({ data }: { data: CategoryPoint[] }) {
  // §5.4/M26: keep ≤6 slices by folding the tail into "Other" instead of dropping it.
  const sorted = [...data].sort((a, b) => b.count - a.count);
  const head = sorted.slice(0, 5);
  const otherCount = sorted.slice(5).reduce((sum, point) => sum + point.count, 0);
  const rows = otherCount > 0 ? [...head, { categoryName: "Other", count: otherCount }] : sorted.slice(0, 6);
  if (rows.length === 0) {
    return <p className="py-12 text-center text-sm text-text-muted">No category data yet.</p>;
  }
  const colors = categoryColors(rows.map((row) => row.categoryName));
  return (
    <>
      <div aria-label="Tickets by category, values labelled on each slice" className="settle h-48" role="img">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart accessibilityLayer={false}>
            <Pie
              data={rows}
              dataKey="count"
              nameKey="categoryName"
              innerRadius={40}
              outerRadius={65}
              paddingAngle={2}
              labelLine={false}
              label={renderSliceLabel}
              isAnimationActive={false}
            >
              {rows.map((row) => (
                <Cell key={row.categoryName} fill={colors.get(row.categoryName) ?? CATEGORY_OTHER} />
              ))}
            </Pie>
            <Tooltip {...tooltipProps} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      {/* Text alternative: same values, no hover or hue required (§5.4/H3). */}
      <table className="mt-3 w-full text-xs" data-numeric>
        <caption className="sr-only">Ticket counts by category</caption>
        <thead>
          <tr>
            <th scope="col" className="py-1 text-left text-2xs font-semibold text-neutral-fg">Category</th>
            <th scope="col" className="py-1 text-right text-2xs font-semibold text-neutral-fg">Tickets</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.categoryName}>
              <td className="py-1 text-text">
                <span
                  className="mr-2 inline-block h-2 w-2 rounded-sm align-middle"
                  style={{ backgroundColor: colors.get(row.categoryName) ?? CATEGORY_OTHER }}
                  aria-hidden="true"
                />
                {row.categoryName}
              </td>
              <td className="py-1 text-right tabular-nums text-text-secondary">{row.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

export function AgentLeaderboard({ data }: { data: AgentPerformance[] }) {
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-center">
        <p className="text-sm font-semibold text-text">No agent activity yet</p>
        <p className="text-sm text-text-muted">Resolved tickets from the last 30 days will appear here.</p>
      </div>
    );
  }
  return (
    <div className="settle overflow-x-auto">
      <table className="w-full text-left text-xs">
        <caption className="sr-only">Agent performance, last 30 days</caption>
        <thead>
          <tr className="h-10 border-b border-border bg-surface-raised">
            <th scope="col" className="px-3 py-2 text-2xs font-semibold uppercase text-neutral-fg">Agent</th>
            <th scope="col" className="px-3 py-2 text-right text-2xs font-semibold uppercase text-neutral-fg">Open</th>
            <th scope="col" className="px-3 py-2 text-right text-2xs font-semibold uppercase text-neutral-fg">Resolved (30d)</th>
            <th scope="col" className="px-3 py-2 text-right text-2xs font-semibold uppercase text-neutral-fg">Avg resolution</th>
          </tr>
        </thead>
        <tbody>
          {data.map((agent) => (
            <tr key={agent.userId} className="h-11 border-b border-divider last:border-b-0">
              <td className="px-3 py-2 font-medium text-text">{agent.agentName}</td>
              <td className="px-3 py-2 text-right tabular-nums text-text">{agent.openAssigned}</td>
              <td className="px-3 py-2 text-right">
                <span className="inline-flex h-5 items-center rounded-sm bg-success-soft px-2 text-2xs font-semibold tabular-nums text-success-fg">{agent.resolvedLast30Days}</span>
              </td>
              <td className="px-3 py-2 text-right tabular-nums text-text-muted">
                {agent.avgResolutionMinutes > 0 ? `${Math.round(agent.avgResolutionMinutes)} min` : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
