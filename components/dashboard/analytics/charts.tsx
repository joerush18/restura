"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

// Single-series charts use --primary, so they follow the owner's dashboard accent.
const INK = "hsl(var(--primary))";
const MUTED = "hsl(var(--muted-foreground))";
const tick = { fontSize: 12, fill: MUTED };

export const money = (n: number, cents = false) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 })}`;
const axisMoney = (n: number) => (n >= 1000 ? `$${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `$${n}`);

function Tip({ active, payload, label, unit }: { active?: boolean; payload?: { value: number }[]; label?: string; unit: "money" | "orders" }) {
  if (!active || !payload?.length) return null;
  const v = payload[0].value;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-sm shadow-elevated">
      <p className="font-semibold text-foreground">{label}</p>
      <p className="mt-0.5 tabular-nums text-muted-foreground">
        {unit === "money" ? money(v, true) : `${v} ${v === 1 ? "order" : "orders"}`}
      </p>
    </div>
  );
}

export function EmptyChart({ text }: { text: string }) {
  return (
    <div className="flex h-full min-h-[10rem] items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
      {text}
    </div>
  );
}

export function TrendChart({ data }: { data: { label: string; revenue: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="analyticsTrend" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={INK} stopOpacity={0.2} />
            <stop offset="100%" stopColor={INK} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="4 4" vertical={false} />
        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={tick} tickMargin={10} minTickGap={24} />
        <YAxis axisLine={false} tickLine={false} width={48} tick={tick} tickFormatter={axisMoney} allowDecimals={false} />
        <Tooltip content={<Tip unit="money" />} cursor={{ stroke: MUTED, strokeDasharray: "4 4" }} />
        <Area
          type="monotone"
          dataKey="revenue"
          stroke={INK}
          strokeWidth={2}
          fill="url(#analyticsTrend)"
          dot={false}
          activeDot={{ r: 5, strokeWidth: 2, stroke: "hsl(var(--card))" }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/** Vertical columns (busiest hours). */
export function ColumnChart({ data, unit }: { data: { label: string; value: number }[]; unit: "money" | "orders" }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="4 4" vertical={false} />
        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={tick} tickMargin={8} interval={2} />
        <YAxis axisLine={false} tickLine={false} width={32} tick={tick} allowDecimals={false} />
        <Tooltip content={<Tip unit={unit} />} cursor={{ fill: "hsl(var(--muted))" }} />
        <Bar dataKey="value" fill={INK} radius={[4, 4, 0, 0]} maxBarSize={18} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Ranked horizontal bars as plain HTML: labels never clip, and it reads on mobile. */
export function RankBars({ rows, format }: { rows: { label: string; value: number; note?: string }[]; format: (n: number) => string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label} title={`${r.label}: ${format(r.value)}`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-medium text-foreground">{r.label}</span>
            <span className="shrink-0 tabular-nums text-muted-foreground">
              {r.note && <span className="mr-2">{r.note}</span>}
              <span className="font-semibold text-foreground">{format(r.value)}</span>
            </span>
          </div>
          <div className="h-2 rounded-full bg-muted" aria-hidden>
            <div className="h-2 rounded-full bg-primary" style={{ width: `${Math.max((r.value / max) * 100, 2)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
