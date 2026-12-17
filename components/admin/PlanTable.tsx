"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import { Textarea } from "@restura/components/ui/textarea";
import { Dialog, DialogContent, DialogTitle } from "@restura/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@restura/components/ui/select";
import Busy from "@restura/components/custom/Busy";
import { listPlans, setPlan, type AdminRow } from "@restura/actions/admin/action";
import { daysLeft, planOf } from "@restura/lib/plans/features";
import { showErrorToast, showSuccessToast } from "@restura/lib/utils/toast-utils";
import { cn } from "@restura/lib/utils";

const fields = (r: AdminRow) => ({ plan: r.plan, planUntil: r.planUntil ? new Date(r.planUntil) : null });

function tierLabel(r: AdminRow) {
  const now = new Date();
  const tier = planOf(fields(r), now);
  const left = daysLeft(fields(r), now);
  if (tier === "FREE") return { text: "Free", cls: "bg-muted text-muted-foreground" };
  if (tier === "PRO_GRACE") return { text: `Grace · ${left}d`, cls: "bg-warning/10 text-warning" };
  return { text: left === null ? "Pro" : `Pro · ${left}d left`, cls: "bg-highlight/10 text-highlight" };
}

const day = (iso: string | null) => (iso ? iso.slice(0, 10) : "");

export default function PlanTable({ initial }: { initial: AdminRow[] }) {
  const [rows, setRows] = useState(initial);
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<AdminRow | null>(null);
  const [form, setForm] = useState({ plan: "PRO", until: "", note: "" });
  const [saving, setSaving] = useState(false);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? rows.filter((r) => `${r.name} ${r.email} ${r.id}`.toLowerCase().includes(s)) : rows;
  }, [rows, q]);

  const open = (r: AdminRow) => {
    setEdit(r);
    setForm({ plan: r.plan, until: day(r.planUntil), note: r.planNote ?? "" });
  };

  const save = async () => {
    if (!edit) return;
    setSaving(true);
    try {
      // The end date is the end of that day (UTC).
      await setPlan(edit.id, { plan: form.plan, planUntil: form.until ? `${form.until}T23:59:59Z` : null, planNote: form.note });
      setRows(await listPlans());
      showSuccessToast("Plan saved", edit.name ?? edit.id);
      setEdit(null);
    } catch (e) {
      showErrorToast("Couldn't save", (e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-8 space-y-4">
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or id" aria-label="Search restaurants" className="h-10 rounded-full pl-10" />
      </div>

      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {shown.map((r) => {
          const t = tierLabel(r);
          return (
            <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
              <div className="min-w-0 flex-1 basis-56">
                <p className="truncate font-semibold">{r.name || "(no name)"}</p>
                <p className="truncate text-sm text-muted-foreground">{r.email}</p>
                {r.planNote && <p className="truncate text-xs text-muted-foreground">Note: {r.planNote}</p>}
              </div>
              <span className="text-sm text-muted-foreground tabular-nums">Joined {day(r.createdAt)}</span>
              {r.aiCostMicros > 0 && <span className="text-sm text-muted-foreground tabular-nums">AI this month ${(r.aiCostMicros / 1e6).toFixed(2)}</span>}
              <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", t.cls)}>{t.text}</span>
              <Button type="button" variant="outline" size="sm" className="h-10 rounded-full" onClick={() => open(r)}>
                Edit
              </Button>
            </li>
          );
        })}
        {!shown.length && <li className="p-8 text-center text-sm text-muted-foreground">No restaurants match.</li>}
      </ul>

      <Dialog open={!!edit} onOpenChange={(o) => !o && !saving && setEdit(null)}>
        <DialogContent className="sm:rounded-2xl">
          <DialogTitle>{edit?.name || "Restaurant"}</DialogTitle>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium" htmlFor="admin-plan">Plan</label>
              <Select value={form.plan} onValueChange={(v) => setForm((f) => ({ ...f, plan: v }))}>
                <SelectTrigger id="admin-plan" className="h-10 rounded-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PRO">Pro</SelectItem>
                  <SelectItem value="FREE">Free</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium" htmlFor="admin-until">Pro until</label>
              <div className="flex gap-2">
                <Input id="admin-until" type="date" value={form.until} onChange={(e) => setForm((f) => ({ ...f, until: e.target.value }))} className="h-10 rounded-full" disabled={form.plan === "FREE"} />
                <Button type="button" variant="ghost" className="h-10 rounded-full" onClick={() => setForm((f) => ({ ...f, until: "" }))}>
                  No end date
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Empty means Pro with no end date. After the end date there are 7 days&apos; grace.</p>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium" htmlFor="admin-note">Note</label>
              <Textarea id="admin-note" value={form.note} maxLength={500} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} placeholder="e.g. Paid by bank transfer until March" className="rounded-2xl" />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" className="h-10 rounded-full" disabled={saving} onClick={() => setEdit(null)}>Cancel</Button>
              <Button type="button" className="h-10 rounded-full px-5" disabled={saving} onClick={save}>{saving ? <Busy>Saving…</Busy> : "Save"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
