"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Copy, Crown, Loader2, MailPlus, MoreHorizontal, Sparkles } from "lucide-react";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@restura/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@restura/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@restura/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@restura/components/ui/alert-dialog";
import Busy from "@restura/components/custom/Busy";
import RoleEditor from "@restura/components/dashboard/team/RoleEditor";
import { cn } from "@restura/lib/utils";
import { showErrorToast, showSuccessToast } from "@restura/lib/utils/toast-utils";
import { BUILT_IN_KEYS, BUILT_IN_ROLES } from "@restura/lib/team/permissions";
import { getTeam, inviteMember, removeMember, resendInvite, setMemberRole, setMemberStatus, type MemberRow, type TeamPage } from "@restura/actions/team/action";

const STATUS = {
  INVITED: { word: "Invited", chip: "bg-chart-3/15 text-foreground" },
  ACTIVE: { word: "Active", chip: "bg-success/15 text-foreground" },
  DISABLED: { word: "Switched off", chip: "bg-muted text-muted-foreground" },
} as const;

function ago(iso: string | null) {
  if (!iso) return "Not signed in yet";
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (min < 2) return "Active now";
  if (min < 60) return `Active ${min} min ago`;
  if (min < 48 * 60) return `Active ${Math.round(min / 60)} h ago`;
  return `Active ${Math.round(min / 1440)} days ago`;
}

/** The role picker value: a built-in key, or "custom:<id>". */
const roleValue = (m: { role: string; customRoleId: string | null }) => (m.role === "custom" ? `custom:${m.customRoleId}` : m.role);
const splitRole = (v: string) => (v.startsWith("custom:") ? { role: "custom", customRoleId: v.slice(7) } : { role: v, customRoleId: null });

function RoleSelect({ team, value, onChange, disabled, id, label }: { team: TeamPage; value: string; onChange: (v: string) => void; disabled?: boolean; id?: string; label: string }) {
  return (
    <div className="relative flex">
    <select
      id={id}
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 w-full min-w-[9.5rem] cursor-pointer appearance-none rounded-full border border-border bg-background pl-4 pr-10 text-sm transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
    >
      {BUILT_IN_KEYS.filter((k) => team.meIsOwner || k !== "admin" || value === "admin").map((k) => (
        <option key={k} value={k} disabled={!team.meIsOwner && k === "admin"}>
          {BUILT_IN_ROLES[k].name}
        </option>
      ))}
      {team.pro &&
        team.roles.map((r) => (
          <option key={r.id} value={`custom:${r.id}`}>
            {r.name}
          </option>
        ))}
    </select>
    <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
    </div>
  );
}

export default function TeamView({ businessId, initial }: { businessId: string; initial: TeamPage }) {
  const [team, setTeam] = useState(initial);
  const [inviting, setInviting] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("floor");
  const [busy, setBusy] = useState<string | null>(null);
  const [link, setLink] = useState<{ email: string; url: string; emailed: boolean } | null>(null);
  const [removing, setRemoving] = useState<MemberRow | null>(null);

  const reload = async () => setTeam(await getTeam(businessId));
  const full = team.limit !== null && team.used >= team.limit;

  const run = async (key: string, fn: () => Promise<{ ok: boolean; message?: string }>, done?: string) => {
    setBusy(key);
    try {
      const r = await fn();
      if (!r.ok) showErrorToast("Not saved", r.message ?? "Please try again.");
      else if (done) showSuccessToast(done, "");
      await reload();
      return r.ok;
    } catch {
      showErrorToast("Couldn't save", "Please try again.");
      return false;
    } finally {
      setBusy(null);
    }
  };

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("invite");
    try {
      const r = await inviteMember(businessId, { email, ...splitRole(role) });
      if (!r.ok) return showErrorToast("Not invited", r.message);
      setInviting(false);
      setLink({ email: email.trim(), url: r.link, emailed: r.emailed });
      setEmail("");
      await reload();
    } catch {
      showErrorToast("Couldn't send the invite", "Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const resend = async (m: MemberRow) => {
    setBusy(m.id);
    try {
      const r = await resendInvite(businessId, m.id);
      if (!r.ok) return showErrorToast("Not sent", r.message);
      setLink({ email: m.email, url: r.link, emailed: r.emailed });
      await reload();
    } finally {
      setBusy(null);
    }
  };

  return (
    <Tabs defaultValue="users" className="space-y-5">
      <TabsList className="rounded-full">
        <TabsTrigger value="users" className="rounded-full">
          Users
        </TabsTrigger>
        <TabsTrigger value="roles" className="rounded-full">
          Roles
        </TabsTrigger>
      </TabsList>

      <TabsContent value="users" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {team.limit === null ? `${team.used} staff` : `${team.used} of ${team.limit} staff on Free`}
          </p>
          <Button className="h-11 rounded-full" disabled={full} onClick={() => setInviting(true)}>
            <MailPlus className="mr-2 h-4 w-4" aria-hidden />
            Invite someone
          </Button>
        </div>

        {full && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-highlight/30 bg-highlight/5 p-4 text-sm">
            <Sparkles className="h-4 w-4 shrink-0 text-highlight" aria-hidden />
            <p className="flex-1">Free includes 2 staff. Upgrade to Pro for your whole team and custom roles.</p>
            <Link href={`/${businessId}/settings/plan`} className="font-semibold text-primary underline-offset-4 hover:underline">
              See Pro
            </Link>
          </div>
        )}

        <ul className="divide-y divide-border rounded-2xl border border-border bg-card shadow-soft">
          <li className="flex items-center gap-3 p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Crown className="h-4 w-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Owner</p>
              <p className="text-sm text-muted-foreground">Full access, plan and payments. Can&apos;t be changed.</p>
            </div>
          </li>
          {team.members.length === 0 && (
            <li className="p-8 text-center text-sm text-muted-foreground">No staff yet. Invite your team so each person signs in with their own email.</li>
          )}
          {team.members.map((m) => {
            const st = STATUS[m.status];
            const locked = !team.meIsOwner && m.role === "admin";
            return (
              <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold uppercase">
                  {(m.name || m.email).charAt(0)}
                </span>
                <div className="min-w-0 flex-1 basis-48">
                  <p className="truncate font-semibold">{m.name || m.email}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {m.name ? `${m.email} · ` : ""}
                    {m.status === "INVITED" ? (m.expired ? "Invite expired" : "Invite sent") : m.status === "ACTIVE" ? ago(m.lastSeenAt) : "Can't sign in"}
                  </p>
                </div>
                <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", m.blocked ? "bg-warning/15 text-foreground" : st.chip)}>
                  {m.blocked ? "Needs Pro" : st.word}
                </span>
                <RoleSelect
                  team={team}
                  label={`Role for ${m.name || m.email}`}
                  value={roleValue(m)}
                  disabled={locked || busy === m.id}
                  onChange={(v) => run(m.id, () => setMemberRole(businessId, m.id, v.startsWith("custom:") ? "custom" : v, splitRole(v).customRoleId), "Role changed")}
                />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full" aria-label={`More for ${m.name || m.email}`} disabled={locked || busy === m.id}>
                      {busy === m.id ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <MoreHorizontal className="h-4 w-4" />}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {m.status === "INVITED" && <DropdownMenuItem onSelect={() => resend(m)}>Send a new invite</DropdownMenuItem>}
                    {m.status === "DISABLED" ? (
                      <DropdownMenuItem onSelect={() => run(m.id, () => setMemberStatus(businessId, m.id, "ACTIVE"), "Turned back on")}>Turn back on</DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem onSelect={() => run(m.id, () => setMemberStatus(businessId, m.id, "DISABLED"), "Switched off")}>Switch off</DropdownMenuItem>
                    )}
                    <DropdownMenuItem className="text-destructive" onSelect={() => setRemoving(m)}>
                      Remove
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            );
          })}
        </ul>
      </TabsContent>

      <TabsContent value="roles">
        <RoleEditor businessId={businessId} team={team} onSaved={reload} />
      </TabsContent>

      <Dialog open={inviting} onOpenChange={setInviting}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogTitle>Invite someone</DialogTitle>
          <DialogDescription>They get an email with a link and sign in with that same email address.</DialogDescription>
          <form onSubmit={invite} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="invite-email" className="text-sm font-semibold">
                Email
              </label>
              <Input id="invite-email" type="email" required autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 rounded-full" placeholder="name@example.com" />
            </div>
            <div className="space-y-2">
              <label htmlFor="invite-role" className="text-sm font-semibold">
                Role
              </label>
              <div>
                <RoleSelect id="invite-role" team={team} label="Role" value={role} onChange={setRole} />
              </div>
              <p className="text-xs text-muted-foreground">
                {role.startsWith("custom:") ? "A custom role you made." : BUILT_IN_ROLES[role as keyof typeof BUILT_IN_ROLES]?.blurb}
              </p>
            </div>
            <Button type="submit" className="h-11 w-full rounded-full" disabled={busy === "invite"}>
              {busy === "invite" ? <Busy>Sending…</Busy> : "Send invite"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!link} onOpenChange={(o) => !o && setLink(null)}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogTitle>{link?.emailed ? "Invite sent" : "Send them this link"}</DialogTitle>
          <DialogDescription>
            {link?.emailed
              ? `We emailed ${link.email}. You can also send them this link. It works for 7 days.`
              : `Emails aren't set up, so send ${link?.email} this link yourself. It works for 7 days.`}
          </DialogDescription>
          <div className="flex gap-2">
            <Input readOnly value={link?.url ?? ""} aria-label="Invite link" className="h-11 rounded-full" onFocus={(e) => e.currentTarget.select()} />
            <Button
              type="button"
              variant="outline"
              className="h-11 shrink-0 rounded-full"
              onClick={() => link && navigator.clipboard.writeText(link.url).then(() => showSuccessToast("Link copied", ""), () => {})}
            >
              <Copy className="mr-2 h-4 w-4" aria-hidden />
              Copy
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogTitle>Remove {removing?.name || removing?.email}?</AlertDialogTitle>
          <AlertDialogDescription>They lose access straight away. What they did stays in the activity log. You can invite them again later.</AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Keep</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => removing && run(removing.id, () => removeMember(businessId, removing.id), "Removed").then(() => setRemoving(null))}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Tabs>
  );
}
