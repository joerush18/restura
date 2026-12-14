"use client";

import React from "react";
import { cn } from "@restura/lib/utils";
import { toMin } from "@restura/lib/floor/floor";
import type { FloorBooking, FloorTable } from "@restura/actions/floor/action";
import { clock, firstName } from "./shared";

const TONE: Record<string, string> = {
  PENDING: "border-warning/50 bg-warning/15",
  CONFIRMED: "border-chart-3/50 bg-chart-3/15",
  SEATED: "border-foreground bg-foreground text-background",
  COMPLETED: "border-border bg-muted text-muted-foreground",
  NO_SHOW: "border-destructive/40 bg-destructive/10 text-muted-foreground line-through",
};

/** Today at a glance: tables down the side, hours across, bookings as blocks. */
export default function Timeline({
  tables,
  bookings,
  nowMin,
  onOpen,
}: {
  tables: FloorTable[];
  bookings: FloorBooking[];
  nowMin: number;
  onOpen: (tableId: string) => void;
}) {
  const times = bookings.flatMap((b) => [toMin(b.startTime), toMin(b.endTime)]).filter((n) => !Number.isNaN(n));
  const from = Math.floor(Math.min(11 * 60, ...times) / 60) * 60;
  const to = Math.ceil(Math.max(22 * 60, ...times) / 60) * 60;
  const pct = (m: number) => ((m - from) / (to - from)) * 100;
  const hours = Array.from({ length: (to - from) / 60 + 1 }, (_, i) => from + i * 60);
  const unassigned = bookings.filter((b) => !b.tableId);
  const rows: { id: string | null; label: string; sub: string; items: FloorBooking[] }[] = [
    ...tables.filter((t) => t.isActive).map((t) => ({ id: t.id, label: t.name, sub: `${t.capacity} seats`, items: bookings.filter((b) => b.tableId === t.id) })),
    ...(unassigned.length ? [{ id: null, label: "No table yet", sub: `${unassigned.length}`, items: unassigned }] : []),
  ];

  return (
    <div className="overflow-x-auto rounded-3xl border border-border bg-card">
      <div className="min-w-[760px] p-4">
        <div className="relative ml-28 h-6">
          {hours.map((h) => (
            <span
              key={h}
              className={cn("absolute whitespace-nowrap text-xs text-muted-foreground", h === to ? "-translate-x-full" : "-translate-x-1/2")}
              style={{ left: `${pct(h)}%` }}
            >
              {clock(`${h / 60}:00`).replace(":00", "")}
            </span>
          ))}
        </div>
        <ul className="space-y-1.5">
          {rows.map((r) => (
            <li key={r.id ?? "none"} className="flex items-center gap-3">
              <div className="w-[6.25rem] shrink-0">
                <p className="truncate text-sm font-semibold">{r.label}</p>
                <p className="text-xs text-muted-foreground">{r.sub}</p>
              </div>
              <div className="relative h-12 flex-1 rounded-xl bg-muted/60">
                {hours.map((h) => (
                  <span key={h} className="absolute inset-y-0 w-px bg-border" style={{ left: `${pct(h)}%` }} aria-hidden />
                ))}
                {nowMin >= from && nowMin <= to && (
                  <span className="absolute inset-y-0 z-10 w-0.5 bg-destructive" style={{ left: `${pct(nowMin)}%` }} aria-hidden />
                )}
                {r.items.map((b) => {
                  const s = toMin(b.startTime);
                  const e = Math.max(toMin(b.endTime), s + 30);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => r.id && onOpen(r.id)}
                      disabled={!r.id}
                      title={`${clock(b.startTime)}–${clock(b.endTime)} · ${b.name} · ${b.guests} guests`}
                      className={cn(
                        "absolute inset-y-1 overflow-hidden rounded-lg border px-2 text-left text-xs leading-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        TONE[b.status] ?? TONE.CONFIRMED
                      )}
                      style={{ left: `${pct(s)}%`, width: `${pct(e) - pct(s)}%` }}
                    >
                      <span className="block truncate font-semibold">
                        {firstName(b.name)} · {b.guests}
                      </span>
                      <span className="block truncate opacity-80">{clock(b.startTime)}</span>
                    </button>
                  );
                })}
              </div>
            </li>
          ))}
        </ul>
        {bookings.length === 0 && <p className="mt-4 text-center text-sm text-muted-foreground">No bookings today yet.</p>}
      </div>
    </div>
  );
}
