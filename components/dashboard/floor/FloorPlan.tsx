"use client";

import { useAccess } from "@restura/components/dashboard/team/AccessProvider";

import { useFloorChanges } from "@restura/hooks/useFloorChanges";
import ActivityLog from "@restura/components/dashboard/floor/ActivityLog";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { LayoutGrid, Move, Plus, Printer, Rows3 } from "lucide-react";
import Heading from "@restura/components/custom/Heading";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import { Label } from "@restura/components/ui/label";
import { Skeleton } from "@restura/components/ui/skeleton";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@restura/components/ui/dialog";
import { cn } from "@restura/lib/utils";
import { showErrorToast } from "@restura/lib/utils/toast-utils";
import { tableShape, type TableState } from "@restura/lib/floor/floor";
import { useLiveFeed } from "@restura/components/dashboard/live/LiveFeedProvider";
import { autoAssign, getFloor, moveBooking, saveLayout, saveTable, type FloorBooking, type FloorTable } from "@restura/actions/floor/action";
import TableSheet from "./TableSheet";
import Timeline from "./Timeline";
import { STATE, ORDER_WORD, clock, duration, firstName, minutesSince } from "./shared";

const SHAPE = { round: "h-[5.5rem] w-[5.5rem] rounded-full", square: "h-24 w-24 rounded-3xl", long: "h-[5.5rem] w-40 rounded-3xl" };

function statusLine(t: FloorTable, now: number) {
  if (!t.isActive) return "Switched off";
  if (t.state === "seated") {
    const parts = [duration(minutesSince(t.since, now))];
    if (t.order) parts.push(ORDER_WORD[t.order.status] ?? "");
    else if (t.guests) parts.push(`${t.guests} guests`);
    return parts.join(" · ");
  }
  if (t.state === "reserved" && t.nextBooking) return `${clock(t.nextBooking.startTime)} · ${firstName(t.nextBooking.name)}`;
  if (t.state === "clearing") return "Needs clearing";
  return `${t.capacity} seats`;
}

export default function FloorPlan({ restaurantId, openTable: openFirst = null }: { restaurantId: string; openTable?: string | null }) {
  const { ordersVersion, bookingsVersion } = useLiveFeed();
  const [data, setData] = useState<{ tables: FloorTable[]; bookings: FloorBooking[] } | null>(null);
  const [view, setView] = useState<"floor" | "timeline">("floor");
  // ?table= reopens that table's panel, e.g. coming back from taking its order.
  const [openId, setOpenId] = useState<string | null>(openFirst);
  const [now, setNow] = useState(() => Date.now());
  const access = useAccess();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Record<string, { x: number; y: number }>>({});
  const [adding, setAdding] = useState(false);
  const [newTable, setNewTable] = useState({ name: "", capacity: 4 });
  const canvas = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; px: number; py: number; x: number; y: number } | null>(null);

  const [loads, setLoads] = useState(0);
  const load = useCallback(() => {
    getFloor(restaurantId, new Date().getTimezoneOffset())
      .then((d) => {
        setData(d);
        setNow(Date.now());
        setLoads((n) => n + 1); // the Activity lists reload with the floor
      })
      .catch(() => setData((prev) => prev ?? { tables: [], bookings: [] }));
  }, [restaurantId]);

  useEffect(load, [load, ordersVersion, bookingsVersion]);
  // Changes from other devices (a waiter's order, a table seated elsewhere) show up within a few seconds.
  useFloorChanges(restaurantId, load);
  // Timers and "reserved soon" move with the clock: refresh every minute.
  useEffect(() => {
    const id = setInterval(() => (document.visibilityState === "visible" ? load() : setNow(Date.now())), 60_000);
    return () => clearInterval(id);
  }, [load]);

  const tables = data?.tables ?? [];
  const pos = (t: FloorTable) => draft[t.id] ?? { x: t.x, y: t.y };
  const counts = tables.filter((t) => t.isActive).reduce<Record<TableState, number>>(
    (c, t) => ({ ...c, [t.state]: c[t.state] + 1 }),
    { free: 0, reserved: 0, seated: 0, clearing: 0 }
  );
  const needsTable = (data?.bookings ?? []).filter((b) => !b.tableId && (b.status === "PENDING" || b.status === "CONFIRMED"));
  const local = new Date(now);
  const nowMin = local.getHours() * 60 + local.getMinutes();

  const onPointerDown = (e: React.PointerEvent, t: FloorTable) => {
    if (!editing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = pos(t);
    drag.current = { id: t.id, px: e.clientX, py: e.clientY, x: p.x, y: p.y };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const box = canvas.current?.getBoundingClientRect();
    if (!d || !box) return;
    const x = Math.max(0, Math.min(100, d.x + ((e.clientX - d.px) / box.width) * 100));
    const y = Math.max(0, Math.min(100, d.y + ((e.clientY - d.py) / box.height) * 100));
    setDraft((prev) => ({ ...prev, [d.id]: { x, y } }));
  };
  const nudge = (e: React.KeyboardEvent, t: FloorTable) => {
    const step = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
    if (!editing || !step) return;
    e.preventDefault();
    const p = pos(t);
    setDraft((prev) => ({
      ...prev,
      [t.id]: { x: Math.max(0, Math.min(100, p.x + step[0])), y: Math.max(0, Math.min(100, p.y + step[1])) },
    }));
  };

  const finishEditing = async (save: boolean) => {
    if (save && Object.keys(draft).length) {
      try {
        await saveLayout(restaurantId, Object.entries(draft).map(([id, p]) => ({ id, ...p })));
        load();
      } catch {
        showErrorToast("Couldn't save layout", "Please try again.");
        return;
      }
    }
    setDraft({});
    setEditing(false);
  };

  /** One tap to untangle overlapping tables: an even grid, in name order. */
  const arrangeGrid = () => {
    const cols = Math.max(1, Math.ceil(Math.sqrt(tables.length * 1.8)));
    const rows = Math.ceil(tables.length / cols);
    setDraft(
      Object.fromEntries(
        tables.map((t, i) => [
          t.id,
          { x: (((i % cols) + 0.5) / cols) * 100, y: ((Math.floor(i / cols) + 0.5) / rows) * 100 },
        ])
      )
    );
  };

  const addTable = async () => {
    const r = await saveTable(restaurantId, newTable).catch(() => ({ ok: false, message: "Please try again." }));
    if (!r.ok) return showErrorToast("Couldn't add table", r.message);
    setAdding(false);
    setNewTable({ name: "", capacity: 4 });
    load();
  };

  const openTable = tables.find((t) => t.id === openId) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Heading
          title="Floor plan"
          subtitle={
            data
              ? `${counts.free} free · ${counts.seated} seated · ${counts.reserved} reserved soon · ${counts.clearing} to clear`
              : "Loading your floor…"
          }
        />
        <div className="flex flex-wrap gap-2">
          {editing ? (
            <>
              <Button variant="outline" className="h-10 rounded-full" onClick={arrangeGrid}>
                <LayoutGrid className="mr-2 h-4 w-4" aria-hidden />
                Arrange in a grid
              </Button>
              <Button variant="outline" className="h-10 rounded-full" onClick={() => setAdding(true)}>
                <Plus className="mr-2 h-4 w-4" aria-hidden />
                Add table
              </Button>
              <Button variant="ghost" className="h-10 rounded-full" onClick={() => finishEditing(false)}>
                Cancel
              </Button>
              <Button className="h-10 rounded-full" onClick={() => finishEditing(true)}>
                Save layout
              </Button>
            </>
          ) : (
            <>
              <div role="tablist" aria-label="View" className="flex rounded-full border border-border bg-card p-1">
                {(
                  [
                    ["floor", "Floor", LayoutGrid],
                    ["timeline", "Today's timeline", Rows3],
                  ] as const
                ).map(([v, label, Icon]) => (
                  <button
                    key={v}
                    role="tab"
                    aria-selected={view === v}
                    onClick={() => setView(v)}
                    className={cn(
                      "flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                    {label}
                  </button>
                ))}
              </div>
              {access.has("floor.layout") && (
                <>
                  <Button variant="outline" className="hidden h-10 rounded-full md:inline-flex" onClick={() => (setView("floor"), setEditing(true))}>
                    <Move className="mr-2 h-4 w-4" aria-hidden />
                    Edit layout
                  </Button>
                  <Button variant="ghost" className="h-10 rounded-full" asChild>
                    <a href={`/print/${restaurantId}/tables`} target="_blank" rel="noreferrer">
                      <Printer className="mr-2 h-4 w-4" aria-hidden />
                      Print QR codes
                    </a>
                  </Button>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {needsTable.length > 0 && !editing && (
        <div className="rounded-2xl border border-chart-3/30 bg-chart-3/5 p-4">
          <p className="text-sm font-semibold">Needs a table today</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {needsTable.map((b) => (
              <li key={b.id} className="flex items-center gap-2 rounded-full bg-card py-1 pl-3 pr-1 text-sm">
                {clock(b.startTime)} · {firstName(b.name)} · {b.guests}
                <select
                  aria-label={`Choose a table for ${b.name}`}
                  className="h-8 rounded-full border border-border bg-background px-2 text-sm"
                  value=""
                  onChange={async (e) => {
                    const v = e.target.value;
                    const r = v === "auto" ? ((await autoAssign(b.id)) ? { ok: true, message: "" } : { ok: false, message: "No free table fits this party." }) : await moveBooking(b.id, v);
                    if (!r.ok) showErrorToast("Couldn't place it", r.message);
                    load();
                  }}
                >
                  <option value="" disabled>
                    Place…
                  </option>
                  <option value="auto">Best free table</option>
                  {tables
                    .filter((t) => t.isActive && t.capacity >= b.guests)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.capacity})
                      </option>
                    ))}
                </select>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!data ? (
        <Skeleton className="aspect-[16/9] w-full rounded-3xl" />
      ) : tables.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-border px-6 py-16 text-center">
          <p className="font-semibold">No tables yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {access.has("floor.layout") ? "Add your tables, then drag them where they really are." : "Ask a manager to add the tables."}
          </p>
          {access.has("floor.layout") && (
            <Button className="rounded-full" onClick={() => (setEditing(true), setAdding(true))}>
              <Plus className="mr-2 h-4 w-4" aria-hidden />
              Add a table
            </Button>
          )}
        </div>
      ) : view === "timeline" && !editing ? (
        <Timeline tables={tables} bookings={data.bookings} nowMin={nowMin} onOpen={setOpenId} />
      ) : (
        <>
          <ul className="flex flex-wrap gap-4 text-sm text-muted-foreground" aria-label="Legend">
            {(Object.keys(STATE) as TableState[]).map((k) => (
              <li key={k} className="flex items-center gap-2">
                <span className={cn("h-2.5 w-2.5 rounded-full", STATE[k].dot)} aria-hidden />
                {STATE[k].label}
              </li>
            ))}
          </ul>

          {/* Floor: drawn to your layout on larger screens */}
          <div
            ref={canvas}
            onPointerMove={onPointerMove}
            onPointerUp={() => (drag.current = null)}
            className={cn(
              "relative hidden aspect-[16/9] w-full rounded-3xl border border-border bg-muted/40 p-6 md:block",
              "bg-[radial-gradient(hsl(var(--border))_1px,transparent_1px)] [background-size:24px_24px]",
              editing && "ring-2 ring-primary/40"
            )}
          >
            {editing && (
              <p className="absolute left-4 top-3 text-xs font-medium text-primary">Drag tables (or focus one and use arrow keys), then Save layout.</p>
            )}
            <div className="relative h-full w-full">
              {tables.map((t) => {
                const p = pos(t);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => !editing && setOpenId(t.id)}
                    onPointerDown={(e) => onPointerDown(e, t)}
                    onKeyDown={(e) => nudge(e, t)}
                    aria-label={`${t.name}, ${t.capacity} seats, ${t.isActive ? STATE[t.state].label : "switched off"}${editing ? ". Use arrow keys to move." : ""}`}
                    className={cn(
                      "absolute flex flex-col items-center justify-center border-2 text-center shadow-soft transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                      SHAPE[tableShape(t.capacity)],
                      t.isActive ? STATE[t.state].node : "border-dashed border-border bg-card text-muted-foreground opacity-60",
                      editing ? "cursor-grab touch-none active:cursor-grabbing" : "hover:shadow-elevated"
                    )}
                    style={{ left: `${p.x}%`, top: `${p.y}%`, transform: `translate(-${p.x}%, -${p.y}%)` }}
                  >
                    <span className="text-sm font-bold">{t.name}</span>
                    <span className="mt-0.5 px-2 text-xs leading-tight opacity-80">{statusLine(t, now)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Phones: same tables as a list */}
          <ul className="grid grid-cols-2 gap-3 md:hidden">
            {tables.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(t.id)}
                  className={cn(
                    "flex min-h-[88px] w-full flex-col items-start justify-center rounded-2xl border-2 p-3 text-left",
                    t.isActive ? STATE[t.state].node : "border-dashed border-border bg-card text-muted-foreground opacity-60"
                  )}
                >
                  <span className="font-bold">{t.name}</span>
                  <span className="text-xs opacity-80">{t.isActive ? STATE[t.state].label : "Switched off"}</span>
                  <span className="text-xs opacity-80">{statusLine(t, now)}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* What's going on in service, newest first */}
      {tables.length > 0 && !editing && <ActivityLog businessId={restaurantId} refresh={loads} />}

      <TableSheet
        table={openTable}
        tables={tables}
        bookings={data?.bookings ?? []}
        businessId={restaurantId}
        refresh={loads}
        now={now}
        onClose={() => setOpenId(null)}
        onChanged={load}
      />

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Add a table</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              addTable();
            }}
          >
            <Label className="block space-y-1.5">
              <span className="text-xs text-muted-foreground">Name</span>
              <Input autoFocus required placeholder={`Table ${tables.length + 1}`} value={newTable.name} onChange={(e) => setNewTable({ ...newTable, name: e.target.value })} className="h-11" />
            </Label>
            <Label className="block space-y-1.5">
              <span className="text-xs text-muted-foreground">Seats</span>
              <Input type="number" min={1} max={30} required value={newTable.capacity} onChange={(e) => setNewTable({ ...newTable, capacity: Number(e.target.value) })} className="h-11" />
            </Label>
            <DialogFooter>
              <Button type="submit" className="h-11 w-full rounded-xl">
                Add table
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
