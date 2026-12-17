"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Cake, ExternalLink, Gift, Search, Stamp, Trash2, Users } from "lucide-react";
import { Switch } from "@restura/components/ui/switch";
import { Button } from "@restura/components/ui/button";
import { Input } from "@restura/components/ui/input";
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
import { cn } from "@restura/lib/utils";
import { badgeText } from "@restura/lib/deals/rules";
import { showErrorToast, showSuccessToast } from "@restura/lib/utils/toast-utils";
import { removeMember, saveClubSettings, type ClubMemberRow, type ClubPage } from "@restura/actions/club/action";
import type { ClubSettings } from "@restura/lib/club/member";

type Kind = ClubSettings["welcomeKind"];
const KINDS: { id: Kind; label: string }[] = [
  { id: "PERCENT", label: "% off" },
  { id: "AMOUNT", label: "$ off" },
  { id: "FREE_DELIVERY", label: "Free delivery" },
];
const said = (kind: Kind, value: number) => (kind === "FREE_DELIVERY" ? "free delivery" : badgeText({ kind, value: value || 0, buyQty: null, getQty: null, getPercent: null }));
const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function Reward({ kind, value, onKind, onValue, label }: { kind: Kind; value: string; onKind: (k: Kind) => void; onValue: (v: string) => void; label: string }) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div role="group" aria-label={`${label}: what it gives`} className="flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <button
            key={k.id}
            type="button"
            aria-pressed={kind === k.id}
            onClick={() => onKind(k.id)}
            className={cn(
              "h-10 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              kind === k.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-muted",
            )}
          >
            {k.label}
          </button>
        ))}
      </div>
      {kind !== "FREE_DELIVERY" && (
        <Input type="number" min={1} aria-label={`${label}: ${kind === "PERCENT" ? "percent off" : "amount off in dollars"}`} value={value} onChange={(e) => onValue(e.target.value)} className="h-10 w-24 rounded-full" />
      )}
    </div>
  );
}

function Row({ icon: Icon, title, hint, on, onToggle, children }: { icon: typeof Gift; title: string; hint: string; on: boolean; onToggle: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <div className="space-y-4 py-5 first:pt-0 last:pb-0">
      <div className="flex items-start gap-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-highlight/10 text-highlight">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{title}</p>
          <p className="text-sm text-muted-foreground">{hint}</p>
        </div>
        <Switch checked={on} onCheckedChange={onToggle} aria-label={title} />
      </div>
      {on && <div className="pl-14">{children}</div>}
    </div>
  );
}

/** The owner's club: switch it on, set the rewards, see members. */
export default function ClubView({ businessId, initial }: { businessId: string; initial: ClubPage }) {
  const router = useRouter();
  const s0 = initial.settings;
  const [s, setS] = useState({
    ...s0,
    loyaltyEvery: String(s0.loyaltyEvery),
    loyaltyRewardValue: String(s0.loyaltyRewardValue),
    welcomeValue: String(s0.welcomeValue),
    birthdayValue: String(s0.birthdayValue),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [removing, setRemoving] = useState<ClubMemberRow | null>(null);
  const [busyRemove, setBusyRemove] = useState(false);
  const set = <K extends keyof typeof s>(k: K, v: (typeof s)[K]) => setS((x) => ({ ...x, [k]: v }));

  const dirty = JSON.stringify(s) !== JSON.stringify({ ...s0, loyaltyEvery: String(s0.loyaltyEvery), loyaltyRewardValue: String(s0.loyaltyRewardValue), welcomeValue: String(s0.welcomeValue), birthdayValue: String(s0.birthdayValue) });

  const save = async (next = s) => {
    setSaving(true);
    setError(null);
    try {
      const r = await saveClubSettings(businessId, next);
      if (!r.ok) setError(r.error);
      else {
        showSuccessToast("Club saved", next.clubOn ? "Guests can join from your website." : "The club is hidden from your website.");
        router.refresh();
      }
    } catch {
      showErrorToast("Couldn't save", "Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? initial.members.filter((m) => m.email.includes(t) || (m.name ?? "").toLowerCase().includes(t)) : initial.members;
  }, [q, initial.members]);

  const confirmRemove = async () => {
    if (!removing) return;
    setBusyRemove(true);
    try {
      await removeMember(businessId, removing.id);
      showSuccessToast("Member removed", removing.email);
      setRemoving(null);
      router.refresh();
    } catch {
      showErrorToast("Couldn't remove", "Please try again.");
    } finally {
      setBusyRemove(false);
    }
  };

  const stats = [
    { label: "Members", value: initial.stats.members },
    { label: "New this month", value: initial.stats.newThisMonth },
    { label: "Rewards earned", value: initial.stats.rewardsEarned },
    { label: "Rewards used", value: initial.stats.rewardsUsed },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">Club</h1>
          <p className="text-muted-foreground">Your own guest club. Guests join with their email; their past orders count straight away.</p>
        </div>
        <a href={`/restaurant/${businessId}/club`} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-medium transition-colors hover:bg-muted">
          See the club page <ExternalLink className="h-4 w-4" aria-hidden />
        </a>
      </div>

      {s0.clubOn && !initial.signInReady && (
        <div role="alert" className="flex gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm">
          <AlertTriangle className="h-5 w-5 shrink-0 text-warning" aria-hidden />
          <p>
            <span className="font-semibold">Guests can&apos;t sign in yet.</span> Add <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">GUEST_SESSION_SECRET</code> (any long random text, 16+ characters) to your environment settings and redeploy. Until then the club stays hidden.
          </p>
        </div>
      )}

      <section aria-labelledby="club-on" className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-soft md:p-6">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Users className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="club-on" className="text-lg font-bold">
            Club on your website
          </h2>
          <p className="text-sm text-muted-foreground">Adds &quot;Join the club&quot; to your website and checkout. Ordering without joining stays just as quick.</p>
        </div>
        <Switch
          checked={s.clubOn}
          disabled={saving}
          onCheckedChange={(clubOn) => {
            const next = { ...s, clubOn };
            setS(next);
            save(next);
          }}
          aria-labelledby="club-on"
        />
      </section>

      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((x) => (
          <div key={x.label} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <dt className="text-sm text-muted-foreground">{x.label}</dt>
            <dd className="mt-1 text-3xl font-bold tabular-nums">{x.value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="rewards-title" className="rounded-2xl border border-border bg-card p-5 shadow-soft md:p-6">
        <h2 id="rewards-title" className="text-lg font-bold">
          Rewards
        </h2>
        <p className="mb-5 text-sm text-muted-foreground">Each reward is a one-time code emailed to the member. Codes last 30 days and only work with their email.</p>
        <div className="divide-y divide-border">
          <Row icon={Stamp} title="Loyalty stamps" hint="A stamp for every delivered or collected order. A full card earns a reward." on={s.loyaltyOn} onToggle={(v) => set("loyaltyOn", v)}>
            <div className="space-y-3">
              <label className="flex flex-wrap items-center gap-3 text-sm">
                Every
                <Input type="number" min={3} max={20} aria-label="Orders for a reward" value={s.loyaltyEvery} onChange={(e) => set("loyaltyEvery", e.target.value)} className="h-10 w-20 rounded-full" />
                orders earns
              </label>
              <Reward label="Loyalty reward" kind={s.loyaltyRewardKind} value={s.loyaltyRewardValue} onKind={(k) => set("loyaltyRewardKind", k)} onValue={(v) => set("loyaltyRewardValue", v)} />
              <p className="text-sm text-muted-foreground">
                Members see: <span className="font-semibold text-foreground">every {s.loyaltyEvery || "?"} orders, {said(s.loyaltyRewardKind, Number(s.loyaltyRewardValue))}</span>
              </p>
            </div>
          </Row>
          <Row icon={Gift} title="Welcome reward" hint="Sent once, when a guest joins." on={s.welcomeOn} onToggle={(v) => set("welcomeOn", v)}>
            <Reward label="Welcome reward" kind={s.welcomeKind} value={s.welcomeValue} onKind={(k) => set("welcomeKind", k)} onValue={(v) => set("welcomeValue", v)} />
          </Row>
          <Row icon={Cake} title="Birthday treat" hint="On the day, to members who added a birthday and said yes to deals by email." on={s.birthdayOn} onToggle={(v) => set("birthdayOn", v)}>
            <Reward label="Birthday treat" kind={s.birthdayKind} value={s.birthdayValue} onKind={(k) => set("birthdayKind", k)} onValue={(v) => set("birthdayValue", v)} />
          </Row>
        </div>
        {error && (
          <p role="alert" className="mt-4 text-sm font-medium text-destructive">
            {error}
          </p>
        )}
        {dirty && (
          <Button type="button" className="mt-5 h-10 rounded-full px-5" disabled={saving} onClick={() => save()}>
            {saving ? <Busy>Saving…</Busy> : "Save rewards"}
          </Button>
        )}
      </section>

      <section aria-labelledby="members-title" className="rounded-2xl border border-border bg-card p-5 shadow-soft md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="members-title" className="text-lg font-bold">
            Members
          </h2>
          <label className="relative w-full sm:w-72">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email" aria-label="Search members" className="h-10 rounded-full pl-10" />
          </label>
        </div>
        {initial.members.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No members yet. {s0.clubOn ? "Guests can join from your website and checkout." : "Turn the club on to let guests join."}
          </p>
        ) : shown.length === 0 ? (
          <p className="mt-6 text-sm text-muted-foreground">No member matches &quot;{q}&quot;.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {shown.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{m.name || m.email}</p>
                  {m.name && <p className="truncate text-sm text-muted-foreground">{m.email}</p>}
                </div>
                <p className="text-sm text-muted-foreground">
                  {m.orders} {m.orders === 1 ? "order" : "orders"} · joined {day(m.joined)}
                  {m.birthday && ` · birthday ${m.birthday}`}
                  {m.marketing && " · deals by email"}
                </p>
                <button type="button" onClick={() => setRemoving(m)} aria-label={`Remove ${m.email}`} className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-destructive">
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogTitle>Remove {removing?.name || removing?.email}?</AlertDialogTitle>
          <AlertDialogDescription>They leave the club and their unused rewards are deleted. Their orders stay. They can join again later.</AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Keep</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                confirmRemove();
              }}
            >
              {busyRemove ? <Busy>Removing…</Busy> : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
