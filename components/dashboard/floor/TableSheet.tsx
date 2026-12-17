"use client";

import { useAccess } from "@restura/components/dashboard/team/AccessProvider";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { Check, Copy, Download, Minus, Plus } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@restura/components/ui/sheet";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import { Label } from "@restura/components/ui/label";
import { Switch } from "@restura/components/ui/switch";
import { cn } from "@restura/lib/utils";
import { showErrorToast } from "@restura/lib/utils/toast-utils";
import {
  guestsLeft,
  moveBooking,
  saveTable,
  seatBooking,
  seatWalkIn,
  tableReady,
  type FloorBooking,
  type FloorTable,
} from "@restura/actions/floor/action";
import { STATE, ORDER_WORD, clock, duration, minutesSince, orderLink } from "./shared";
import BillPanel from "@restura/components/dashboard/bills/BillPanel";
import ActivityLog from "@restura/components/dashboard/floor/ActivityLog";
import { tableBill } from "@restura/actions/counter/action";
import type { BillView } from "@restura/services/bill.service";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 border-t border-border pt-5">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

export default function TableSheet({
  table,
  tables,
  bookings,
  businessId,
  now,
  onClose,
  onChanged,
  refresh,
}: {
  table: FloorTable | null;
  tables: FloorTable[];
  bookings: FloorBooking[];
  businessId: string;
  now: number;
  onClose: () => void;
  onChanged: () => void;
  /** Bumped by the floor plan on each change it sees; the Activity list reloads with it. */
  refresh: number;
}) {
  const [busy, setBusy] = useState(false);
  const access = useAccess();
  const [guests, setGuests] = useState(2);
  const [name, setName] = useState("");
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const [edit, setEdit] = useState({ name: "", capacity: 4, isActive: true });
  const [bill, setBill] = useState<BillView | null>(null);
  const [unpaid, setUnpaid] = useState(false);

  const tableKey = table?.id;
  const loadBill = React.useCallback(() => {
    if (!tableKey) return;
    tableBill(tableKey)
      .then(setBill)
      .catch(() => setBill(null));
  }, [tableKey]);
  useEffect(() => {
    setBill(null);
    setUnpaid(false);
  }, [tableKey]);
  // Refresh with every floor update, so new rounds show while the panel is open.
  useEffect(loadBill, [loadBill, table]);

  useEffect(() => {
    if (!table) return;
    setGuests(Math.min(2, table.capacity));
    setName("");
    setEdit({ name: table.name, capacity: table.capacity, isActive: table.isActive });
    QRCode.toDataURL(orderLink(window.location.origin, businessId, table.id), { margin: 1, width: 360 })
      .then(setQr)
      .catch(() => setQr(""));
  }, [table, businessId]);

  if (!table) return <Sheet open={false} />;

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      const r = (await fn()) as { ok?: boolean; message?: string; held?: boolean } | undefined;
      if (r && r.ok === false) showErrorToast("Couldn't do that", r.message ?? "");
      else if (!r?.held) onChanged();
    } catch {
      showErrorToast("Couldn't update", "Nothing was changed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const s = STATE[table.state];
  const mine = bookings.filter((b) => b.tableId === table.id);
  const link = orderLink(typeof window === "undefined" ? "" : window.location.origin, businessId, table.id);

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle className="flex items-center gap-3 text-2xl">
            {table.name}
            <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", s.chip)}>{table.isActive ? s.label : "Switched off"}</span>
          </SheetTitle>
          <SheetDescription>{table.capacity} seats</SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* What's happening now */}
          {table.state === "seated" && (
            <div className="space-y-3 rounded-2xl bg-muted p-4">
              <p className="text-3xl font-bold tabular-nums">{duration(minutesSince(table.since, now))}</p>
              <p className="text-sm text-muted-foreground">
                {[table.guestName, table.guests && `${table.guests} guests`].filter(Boolean).join(" · ") || "Seated"}
              </p>
              {table.order && (
                <Link
                  href={`/${businessId}/kitchen`}
                  className="inline-flex rounded-full bg-card px-3 py-1.5 text-sm font-medium hover:bg-background"
                >
                  Order #{table.order.orderNumber.split("-").pop()} · {ORDER_WORD[table.order.status] ?? table.order.status}
                </Link>
              )}
              {access.has("orders.take") && (
                <Link
                  href={`/${businessId}/waiter?table=${table.id}`}
                  className="flex h-11 w-full items-center justify-center rounded-xl border border-border bg-card text-sm font-medium hover:bg-background"
                >
                  Take order
                </Link>
              )}
              {!access.has("floor.seat") ? null : unpaid ? (
                <div role="alert" className="space-y-2 rounded-xl border border-warning/40 bg-warning/10 p-3">
                  <p className="text-sm font-medium">This table hasn&apos;t paid yet.</p>
                  <div className={cn("grid gap-2", access.has("bills.pay") ? "grid-cols-2" : "grid-cols-1")}>
                    {access.has("bills.pay") && <Button className="rounded-full" onClick={() => { setUnpaid(false); document.getElementById("table-bill")?.scrollIntoView({ behavior: "smooth", block: "center" }); }}>
                      Generate bill
                    </Button>}
                    <Button variant="outline" className="rounded-full" disabled={busy} onClick={() => { setUnpaid(false); run(() => guestsLeft(table.id, true)); }}>
                      Leave anyway
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  className="h-11 w-full rounded-xl"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      const r = await guestsLeft(table.id);
                      if (r && "unpaid" in r) {
                        setUnpaid(true);
                        return { ok: true, held: true };
                      }
                    })
                  }
                >
                  Guests left
                </Button>
              )}
            </div>
          )}
          {bill && (
            <div id="table-bill">
              <Section title="This table">
                <BillPanel bill={bill} onSettled={() => { setUnpaid(false); loadBill(); onChanged(); }} />
              </Section>
            </div>
          )}
          {table.state === "clearing" && access.has("floor.seat") && (
            <div className="space-y-3 rounded-2xl bg-warning/10 p-4">
              <p className="text-sm">The guests have gone. Clear and reset the table, then mark it ready.</p>
              <Button className="h-11 w-full rounded-xl" disabled={busy} onClick={() => run(() => tableReady(table.id))}>
                Table is ready
              </Button>
            </div>
          )}
          {(table.state === "free" || table.state === "reserved") && table.isActive && access.has("floor.seat") && (
            <form
              className="space-y-3 rounded-2xl bg-muted p-4"
              onSubmit={(e) => {
                e.preventDefault();
                run(() => seatWalkIn(table.id, guests, name));
              }}
            >
              <p className="text-sm font-semibold">Seat a walk-in</p>
              {table.state === "reserved" && table.nextBooking && (
                <p className="text-sm text-chart-3">
                  Heads up: booked at {clock(table.nextBooking.startTime)} for {table.nextBooking.name}.
                </p>
              )}
              <div className="flex items-center gap-3">
                <Button type="button" variant="outline" size="icon" className="h-11 w-11 rounded-full" aria-label="Fewer guests" onClick={() => setGuests((g) => Math.max(1, g - 1))}>
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-16 text-center text-lg font-semibold tabular-nums" aria-live="polite">
                  {guests} {guests === 1 ? "guest" : "guests"}
                </span>
                <Button type="button" variant="outline" size="icon" className="h-11 w-11 rounded-full" aria-label="More guests" onClick={() => setGuests((g) => Math.min(99, g + 1))}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {guests > table.capacity && <p className="text-sm text-warning">More guests than seats ({table.capacity}).</p>}
              <Label className="block space-y-1.5">
                <span className="text-xs text-muted-foreground">Name (optional)</span>
                <Input value={name} onChange={(e) => setName(e.target.value)} className="h-11 bg-card" />
              </Label>
              <Button type="submit" className="h-11 w-full rounded-xl" disabled={busy}>
                Seat {guests} now
              </Button>
            </form>
          )}

          <ActivityLog businessId={businessId} tableId={table.id} tableName={table.name} refresh={refresh} />

          <Section title="Today's bookings">
            {mine.length === 0 ? (
              <p className="text-sm text-muted-foreground">None for this table today.</p>
            ) : (
              <ul className="space-y-2">
                {mine.map((b) => (
                  <li key={b.id} className="rounded-xl border border-border p-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="font-semibold">
                        {clock(b.startTime)} · {b.name}
                      </p>
                      <span className="text-xs text-muted-foreground">
                        {b.guests} guests · {b.status === "NO_SHOW" ? "No-show" : b.status.charAt(0) + b.status.slice(1).toLowerCase()}
                      </span>
                    </div>
                    {(b.status === "PENDING" || b.status === "CONFIRMED") && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Button size="sm" className="h-9 rounded-full" disabled={busy || table.state === "seated" || !access.has("floor.seat")} onClick={() => run(() => seatBooking(b.id, table.id))}>
                          Seat now
                        </Button>
                        <select
                          aria-label={`Move ${b.name}'s booking to another table`}
                          className="h-9 rounded-full border border-border bg-card px-3 text-sm"
                          value=""
                          disabled={busy}
                          onChange={(e) => run(() => moveBooking(b.id, e.target.value === "none" ? null : e.target.value))}
                        >
                          <option value="" disabled>
                            Move to…
                          </option>
                          {tables
                            .filter((t) => t.id !== table.id && t.isActive)
                            .map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.name} ({t.capacity})
                              </option>
                            ))}
                          <option value="none">No table yet</option>
                        </select>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Order from this table">
            <div className="flex items-start gap-4">
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element -- data URL, nothing to optimise
                <img src={qr} alt={`QR code to order at ${table.name}`} className="h-32 w-32 rounded-lg border border-border bg-white p-1" />
              ) : (
                <div className="h-32 w-32 rounded-lg bg-muted" />
              )}
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Guests scan it to order with this table already picked.</p>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9 rounded-full"
                  onClick={() =>
                    navigator.clipboard?.writeText(link).then(() => {
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    })
                  }
                >
                  {copied ? <Check className="mr-1.5 h-4 w-4" /> : <Copy className="mr-1.5 h-4 w-4" />}
                  <span aria-live="polite">{copied ? "Copied" : "Copy link"}</span>
                </Button>
                {qr && (
                  <a href={qr} download={`${table.name} QR.png`} className="flex items-center text-sm font-medium text-primary hover:underline">
                    <Download className="mr-1.5 h-4 w-4" />
                    Download
                  </a>
                )}
              </div>
            </div>
          </Section>

          {access.has("floor.layout") && (<Section title="Table details">
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                run(() => saveTable(businessId, { id: table.id, ...edit }));
              }}
            >
              <div className="grid grid-cols-[1fr_6rem] gap-3">
                <Label className="space-y-1.5">
                  <span className="text-xs text-muted-foreground">Name</span>
                  <Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} className="h-11" />
                </Label>
                <Label className="space-y-1.5">
                  <span className="text-xs text-muted-foreground">Seats</span>
                  <Input
                    type="number"
                    min={1}
                    max={30}
                    value={edit.capacity}
                    onChange={(e) => setEdit({ ...edit, capacity: Number(e.target.value) })}
                    className="h-11"
                  />
                </Label>
              </div>
              <label className="flex items-center justify-between rounded-xl border border-border px-3 py-2.5 text-sm">
                In use (guests can book and order here)
                <Switch checked={edit.isActive} onCheckedChange={(v) => setEdit({ ...edit, isActive: v })} />
              </label>
              <Button type="submit" className="h-11 w-full rounded-xl" disabled={busy}>
                Save table
              </Button>
            </form>
          </Section>)}
        </div>
      </SheetContent>
    </Sheet>
  );
}
