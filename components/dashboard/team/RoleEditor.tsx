"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, CopyPlus, Lock, Pencil, Trash2 } from "lucide-react";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import { Checkbox } from "@restura/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@restura/components/ui/dialog";
import Busy from "@restura/components/custom/Busy";
import { showErrorToast, showSuccessToast } from "@restura/lib/utils/toast-utils";
import { BUILT_IN_KEYS, BUILT_IN_ROLES, PERMISSION_GROUPS, type BuiltInRole, type Permission } from "@restura/lib/team/permissions";
import { deleteRole, saveRole, type TeamPage } from "@restura/actions/team/action";

type Draft = { id: string | null; name: string; basedOn: string; permissions: string[] };

/** The checklist: read-only for built-in roles, editable in the dialog. */
function Checklist({ value, onToggle }: { value: readonly string[]; onToggle?: (p: Permission, on: boolean) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {PERMISSION_GROUPS.map((g) => (
        <fieldset key={g.name} className="space-y-1.5">
          <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{g.name}</legend>
          {g.items
            .filter((i) => onToggle === undefined || i.id !== "team.manage") // custom roles can't manage the team
            .map((i) => {
              const on = value.includes(i.id);
              return onToggle ? (
                <label key={i.id} className="flex min-h-[2.25rem] cursor-pointer items-center gap-3 text-sm">
                  <Checkbox checked={on} onCheckedChange={(c) => onToggle(i.id, c === true)} />
                  {i.label}
                </label>
              ) : (
                <p key={i.id} className={on ? "flex items-center gap-2 text-sm" : "flex items-center gap-2 text-sm text-muted-foreground/60 line-through"}>
                  <Check className={on ? "h-4 w-4 text-primary" : "h-4 w-4 opacity-0"} aria-hidden />
                  <span className="sr-only">{on ? "Allowed: " : "Not allowed: "}</span>
                  {i.label}
                </p>
              );
            })}
        </fieldset>
      ))}
    </div>
  );
}

export default function RoleEditor({ businessId, team, onSaved }: { businessId: string; team: TeamPage; onSaved: () => Promise<void> }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [open, setOpen] = useState<BuiltInRole | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const copy = (k: BuiltInRole) =>
    setDraft({ id: null, name: `${BUILT_IN_ROLES[k].name} (custom)`, basedOn: k, permissions: BUILT_IN_ROLES[k].permissions.filter((p) => p !== "team.manage") });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setBusy("save");
    try {
      const r = await saveRole(businessId, draft.id, draft);
      if (!r.ok) return showErrorToast("Not saved", r.message);
      showSuccessToast("Role saved", draft.name);
      setDraft(null);
      await onSaved();
    } catch {
      showErrorToast("Couldn't save", "Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const remove = async (id: string) => {
    setBusy(id);
    try {
      const r = await deleteRole(businessId, id);
      if (!r.ok) return showErrorToast("Not deleted", r.message);
      await onSaved();
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h3 className="font-semibold">Built-in roles</h3>
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card shadow-soft">
          {BUILT_IN_KEYS.map((k) => (
            <li key={k} className="p-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="flex items-center gap-2 font-semibold">
                    {BUILT_IN_ROLES[k].name}
                    <Lock className="h-3.5 w-3.5 text-muted-foreground" aria-label="Can't be edited" />
                  </p>
                  <p className="text-sm text-muted-foreground">{BUILT_IN_ROLES[k].blurb}</p>
                </div>
                <Button variant="ghost" className="h-10 rounded-full" aria-expanded={open === k} onClick={() => setOpen(open === k ? null : k)}>
                  {open === k ? "Hide" : "See"} permissions
                </Button>
                {team.pro && (
                  <Button variant="outline" className="h-10 rounded-full" onClick={() => copy(k)}>
                    <CopyPlus className="mr-2 h-4 w-4" aria-hidden />
                    Duplicate
                  </Button>
                )}
              </div>
              {open === k && (
                <div className="mt-4 rounded-2xl bg-muted/40 p-4">
                  <Checklist value={BUILT_IN_ROLES[k].permissions} />
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h3 className="font-semibold">Custom roles</h3>
        {!team.pro ? (
          <p className="rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">
            Copy a built-in role and choose exactly what it can do.{" "}
            <Link href={`/${businessId}/settings/plan`} className="font-semibold text-primary underline-offset-4 hover:underline">
              Custom roles come with Pro.
            </Link>
          </p>
        ) : team.roles.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">None yet. Duplicate a built-in role to make one.</p>
        ) : (
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card shadow-soft">
            {team.roles.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="font-semibold">{r.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {r.permissions.length} permissions · {r.members === 1 ? "1 person" : `${r.members} people`}
                  </p>
                </div>
                <Button variant="outline" className="h-10 rounded-full" onClick={() => setDraft({ id: r.id, name: r.name, basedOn: r.basedOn, permissions: r.permissions })}>
                  <Pencil className="mr-2 h-4 w-4" aria-hidden />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  className="h-10 rounded-full text-destructive"
                  disabled={r.members > 0 || busy === r.id}
                  title={r.members > 0 ? "Give its people another role first" : undefined}
                  onClick={() => remove(r.id)}
                >
                  {busy === r.id ? <Busy>Deleting…</Busy> : (<><Trash2 className="mr-2 h-4 w-4" aria-hidden />Delete</>)}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-2xl sm:max-w-2xl">
          <DialogTitle>{draft?.id ? "Edit role" : "New role"}</DialogTitle>
          <DialogDescription>On Free, people with this role get {draft && BUILT_IN_ROLES[draft.basedOn as BuiltInRole]?.name} access instead.</DialogDescription>
          {draft && (
            <form onSubmit={save} className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="role-name" className="text-sm font-semibold">
                  Name
                </label>
                <Input id="role-name" required maxLength={40} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="h-11 rounded-full" />
              </div>
              <Checklist
                value={draft.permissions}
                onToggle={(p, on) => setDraft({ ...draft, permissions: on ? [...draft.permissions, p] : draft.permissions.filter((x) => x !== p) })}
              />
              <Button type="submit" className="h-11 w-full rounded-full" disabled={busy === "save"}>
                {busy === "save" ? <Busy>Saving…</Busy> : "Save role"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
