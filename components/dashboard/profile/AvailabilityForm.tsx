"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "nextjs-toploader/app";
import { AlertTriangle, CopyCheck, Moon, RotateCcw } from "lucide-react";
import type { Availability } from "@prisma/client";
import { Switch } from "@restura/components/ui/switch";
import { Button } from "@restura/components/ui/button";
import Busy from "@restura/components/custom/Busy";
import { cn } from "@restura/lib/utils";
import { showErrorToast, showSuccessToast } from "@restura/lib/utils/toast-utils";
import { createBusinessAvailability, updateBusinessAvailability } from "@restura/actions/business/action";
import { dayError, planSave, summary, toWeek, type DayHours, type Row } from "@restura/lib/hours/week";
import type { IBusiness } from "@restura/types";

const timeInput =
  "h-10 w-[7.5rem] rounded-full border border-input bg-background px-4 text-sm tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

/** "17:30" → "5:30 pm" */
const pretty = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return Number.isNaN(h) ? hhmm : `${h % 12 || 12}:${String(m || 0).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};

/** The whole week on one card: switch each day on or off, set its hours, save once. */
const AvailabilityForm = ({ business }: { business: IBusiness }) => {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>((business.availabilities ?? []) as Row[]);
  const [week, setWeek] = useState<DayHours[]>(() => toWeek(rows));
  const [saving, setSaving] = useState(false);

  // A refresh from the server replaces what we started from.
  useEffect(() => {
    const fresh = (business.availabilities ?? []) as Row[];
    setRows(fresh);
    setWeek(toWeek(fresh));
  }, [business.availabilities]);

  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const plan = useMemo(() => planSave(rows, week), [rows, week]);
  const dirty = plan.creates.length + plan.updates.length > 0;
  const errors = week.map(dayError);
  const hasErrors = errors.some(Boolean);
  const allClosed = week.every((d) => !d.open);

  const change = (day: string, patch: Partial<DayHours>) =>
    setWeek((w) => w.map((d) => (d.day === day ? { ...d, ...patch } : d)));

  const copyToOpenDays = (from: DayHours) =>
    setWeek((w) => w.map((d) => (d.open ? { ...d, start: from.start, end: from.end } : d)));

  const save = async () => {
    setSaving(true);
    try {
      const [created, updated] = await Promise.all([
        Promise.all(
          plan.creates.map((c) =>
            createBusinessAvailability({ ...c, businessId: business.id, isActive: true } as Availability)
          )
        ),
        Promise.all(plan.updates.map((u) => updateBusinessAvailability(u.id, u as unknown as Availability))),
      ]);
      const next = [
        ...rows.map((r) => (updated.find((u) => u.id === r.id) as Row | undefined) ?? r),
        ...(created as Row[]),
      ];
      setRows(next);
      setWeek(toWeek(next));
      showSuccessToast("Hours saved", "Your public page and bookings use the new hours.");
      router.refresh();
    } catch {
      showErrorToast("Couldn't save", "Some days may not have changed. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
          <p className="font-semibold">{summary(week)}</p>
          <p className="text-sm text-muted-foreground">Times are in your restaurant&apos;s local time.</p>
        </div>

        <ul className="divide-y divide-border">
          {week.map((d, i) => {
            const error = errors[i];
            const overnight = d.open && !error && d.end < d.start;
            const id = `hours-${d.day}`;
            return (
              <li
                key={d.day}
                className={cn(
                  "grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 px-5 py-4 transition-colors sm:grid-cols-[8.5rem_6.5rem_minmax(0,1fr)_auto]",
                  !d.open && "bg-muted/40"
                )}
              >
                <div className="flex items-center gap-2">
                  <span id={id} className={cn("font-semibold", !d.open && "text-muted-foreground")}>
                    {d.day}
                  </span>
                  {d.day === today && (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">Today</span>
                  )}
                </div>

                <label className="flex cursor-pointer items-center gap-2 justify-self-end text-sm sm:justify-self-start">
                  <Switch
                    checked={d.open}
                    onCheckedChange={(open) => change(d.day, { open })}
                    aria-labelledby={id}
                    aria-describedby={`${id}-state`}
                  />
                  <span id={`${id}-state`} className={cn("w-12 font-medium", d.open ? "text-foreground" : "text-muted-foreground")}>
                    {d.open ? "Open" : "Closed"}
                  </span>
                </label>

                <div className="col-span-2 flex flex-wrap items-center gap-x-2 gap-y-2 sm:col-span-1">
                  {d.open ? (
                    <>
                      <input
                        type="time"
                        aria-label={`${d.day} opens at`}
                        value={d.start}
                        onChange={(e) => change(d.day, { start: e.target.value })}
                        className={cn(timeInput, error && "border-destructive")}
                      />
                      <span className="text-muted-foreground" aria-hidden>
                        to
                      </span>
                      <input
                        type="time"
                        aria-label={`${d.day} closes at`}
                        value={d.end}
                        onChange={(e) => change(d.day, { end: e.target.value })}
                        className={cn(timeInput, error && "border-destructive")}
                      />
                      {overnight && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                          <Moon className="h-3.5 w-3.5" aria-hidden />
                          Closes after midnight
                        </span>
                      )}
                      {error && (
                        <p role="alert" className="basis-full text-sm text-destructive">
                          {error}
                        </p>
                      )}
                    </>
                  ) : (
                    <span className="text-sm text-muted-foreground">No bookings this day</span>
                  )}
                </div>

                <div className="hidden justify-self-end sm:block">
                  {d.open && !error && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-10 rounded-full text-muted-foreground hover:text-foreground"
                      onClick={() => copyToOpenDays(d)}
                      title={`Use ${pretty(d.start)} to ${pretty(d.end)} on every open day`}
                    >
                      <CopyCheck className="h-4 w-4 2xl:mr-2" aria-hidden />
                      <span className="sr-only 2xl:not-sr-only">Copy to open days</span>
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {allClosed && (
        <p className="flex items-start gap-2 rounded-2xl bg-warning/10 p-4 text-sm text-warning">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          With every day closed, your public page falls back to standard hours for bookings. Open at least one day.
        </p>
      )}

      {/* Save bar: stays in view while there's something to save */}
      <div
        className={cn(
          "sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card/95 p-3 pl-5 shadow-elevated backdrop-blur transition-opacity",
          dirty ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        aria-hidden={!dirty}
      >
        <p className="text-sm font-medium">
          {hasErrors ? "Fix the highlighted days to save." : "You have unsaved changes."}
        </p>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" className="h-10 rounded-full" disabled={saving} onClick={() => setWeek(toWeek(rows))}>
            <RotateCcw className="mr-2 h-4 w-4" aria-hidden />
            Undo
          </Button>
          <Button type="button" className="h-10 rounded-full px-5" disabled={!dirty || hasErrors || saving} onClick={save}>
            {saving ? <Busy>Saving…</Busy> : "Save hours"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AvailabilityForm;
