"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Gift, RotateCcw } from "lucide-react";
import { cn } from "@restura/lib/utils";
import Busy from "@restura/components/custom/Busy";
import { Switch } from "@restura/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@restura/components/ui/alert-dialog";
import { useCart } from "@restura/components/restaurant/CartProvider";
import type { ClubPageData } from "@restura/services/club.service";
import { fieldLabel, inkButton, underlineField } from "../styles";
import { clubApi, codeKey } from "./api";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WHY: Record<string, string> = { LOYALTY: "Loyalty reward", WELCOME: "Welcome reward", BIRTHDAY: "Birthday treat", COME_BACK: "Come-back reward" };
const money = (n: number) => `$${n.toFixed(2)}`;
const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const until = (ymd: string) => new Date(`${ymd}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display text-3xl">{children}</h2>;
}

/** The signed-in member's club: stamps, rewards, past orders and their settings. */
export default function MyClub({ businessId, base, data }: { businessId: string; base: string; data: ClubPageData }) {
  const router = useRouter();
  const { addMany } = useCart();
  const m = data.member;
  const [form, setForm] = useState({ name: m.name ?? "", birthMonth: m.birthMonth ? String(m.birthMonth) : "", birthDay: m.birthDay ? String(m.birthDay) : "", marketing: m.marketing });
  const [busy, setBusy] = useState<null | "save" | "out" | "leave">(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [againNote, setAgainNote] = useState<string | null>(null);

  const spendNow = (code: string) => {
    try {
      sessionStorage.setItem(codeKey(businessId), code);
    } catch {
      /* storage blocked: they can still type it */
    }
    router.push(`${base}/order#checkout`);
  };

  const orderAgain = (o: ClubPageData["orders"][number]) => {
    const plain = o.items.filter((i) => !i.hasChoices);
    addMany(plain.map((i) => ({ menuId: i.menuId, name: i.title, price: i.price, quantity: i.quantity })));
    if (plain.length < o.items.length) {
      setAgainNote("Added. Dishes with choices (size, spice…) need picking again on the menu.");
      setTimeout(() => router.push(`${base}/order`), 1800);
    } else router.push(`${base}/order#checkout`);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("save");
    setMsg(null);
    try {
      await clubApi("me", "PATCH", {
        businessId,
        name: form.name,
        birthMonth: form.birthMonth ? Number(form.birthMonth) : null,
        birthDay: form.birthDay ? Number(form.birthDay) : null,
        marketing: form.marketing,
      });
      setMsg({ ok: true, text: "Saved" });
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(null);
    }
  };

  const leave = async (kind: "out" | "leave") => {
    setBusy(kind);
    try {
      await (kind === "out" ? clubApi("signout", "POST", { businessId }) : clubApi("me", "DELETE", { businessId }));
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
      setBusy(null);
    }
  };

  const select = "h-12 rounded-full border border-foreground/20 bg-transparent px-4 text-sm focus:border-foreground focus:outline-none";

  return (
    <div className="grid gap-14 lg:grid-cols-12">
      <div className="min-w-0 space-y-14 lg:col-span-7">
        {data.loyalty && (
          <section aria-labelledby="stamps" className="rounded-[2rem] bg-night p-8 text-night-foreground sm:p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-night-muted">Loyalty card</p>
            <h2 id="stamps" className="mt-3 font-display text-3xl">
              {data.loyalty.toGo === 1 ? "One more order" : `${data.loyalty.toGo} more orders`} to <span className="italic text-night-accent">{data.loyalty.reward}</span>
            </h2>
            <ol className="mt-8 flex flex-wrap gap-3" aria-label={`${data.loyalty.stamps} of ${data.loyalty.every} stamps`}>
              {Array.from({ length: data.loyalty.every }, (_, i) => {
                const on = i < data.loyalty!.stamps;
                return (
                  <li
                    key={i}
                    className={cn(
                      "flex h-12 w-12 items-center justify-center rounded-full border-2 text-sm font-semibold tabular-nums",
                      on ? "border-night-accent bg-night-accent text-night" : "border-dashed border-night-foreground/30 text-night-muted",
                    )}
                  >
                    {on ? <Check className="h-5 w-5" aria-label="Stamped" /> : i + 1}
                  </li>
                );
              })}
            </ol>
            <p className="mt-6 text-sm text-night-muted">A stamp for every delivered or collected order.</p>
          </section>
        )}

        <section aria-labelledby="rewards">
          <Heading>
            <span id="rewards">Your rewards</span>
          </Heading>
          {data.rewards.length ? (
            <ul className="mt-6 space-y-3">
              {data.rewards.map((r) => (
                <li key={r.code} className="flex flex-wrap items-center gap-4 rounded-2xl border border-foreground/10 bg-card p-5">
                  <Gift className="h-6 w-6 shrink-0 text-primary" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold first-letter:uppercase">{r.text}</p>
                    <p className="text-sm text-muted-foreground">
                      {WHY[r.reason] ?? "Reward"} · <span className="font-mono">{r.code}</span> · until {until(r.expires)}
                    </p>
                  </div>
                  <button type="button" onClick={() => spendNow(r.code)} className="h-11 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-colors hover:bg-primary">
                    Use now
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-muted-foreground">No rewards right now. They&apos;ll show up here as you earn them.</p>
          )}
        </section>

        <section aria-labelledby="orders">
          <Heading>
            <span id="orders">Past orders</span>
          </Heading>
          {againNote && (
            <p role="status" className="mt-4 rounded-2xl bg-muted px-4 py-3 text-sm">
              {againNote}
            </p>
          )}
          {data.orders.length ? (
            <ul className="mt-6 divide-y divide-foreground/10 border-y border-foreground/10">
              {data.orders.map((o) => (
                <li key={o.number} className="flex flex-wrap items-center gap-4 py-5">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {day(o.at)} · {money(o.total)}
                      {o.status === "CANCELLED" && <span className="ml-2 text-sm text-muted-foreground">Cancelled</span>}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">{o.items.map((i) => `${i.quantity} × ${i.title}`).join(", ") || "Dishes no longer on the menu"}</p>
                  </div>
                  {o.items.length > 0 && (
                    <button type="button" onClick={() => orderAgain(o)} className="inline-flex h-11 items-center gap-2 rounded-full border border-foreground/20 px-5 text-sm font-medium transition-colors hover:border-foreground">
                      <RotateCcw className="h-4 w-4" aria-hidden /> Order again
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-muted-foreground">
              Your orders will show here.{" "}
              <a href={`${base}/order`} className="underline underline-offset-4">
                Start one
              </a>
              .
            </p>
          )}
        </section>
      </div>

      <aside className="min-w-0 lg:col-span-5">
        <form onSubmit={save} className="space-y-7 rounded-[2rem] border border-foreground/10 bg-card p-8">
          <div>
            <h2 className="font-display text-2xl">Your details</h2>
            <p className="mt-1 truncate text-sm text-muted-foreground">
              {m.email} · member since {day(m.since)}
            </p>
          </div>
          <label className="block">
            <span className={fieldLabel}>Name</span>
            <input value={form.name} maxLength={60} autoComplete="name" onChange={(e) => setForm({ ...form, name: e.target.value })} className={underlineField} />
          </label>
          <fieldset>
            <legend className={fieldLabel}>Birthday (for a treat on the day)</legend>
            <div className="mt-2 flex gap-2">
              <select aria-label="Birthday month" value={form.birthMonth} onChange={(e) => setForm({ ...form, birthMonth: e.target.value })} className={cn(select, "flex-1")}>
                <option value="">Month</option>
                {MONTHS.map((name, i) => (
                  <option key={name} value={i + 1}>
                    {name}
                  </option>
                ))}
              </select>
              <select aria-label="Birthday day" value={form.birthDay} onChange={(e) => setForm({ ...form, birthDay: e.target.value })} className={cn(select, "w-24")}>
                <option value="">Day</option>
                {Array.from({ length: 31 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </div>
          </fieldset>
          <label className="flex items-center justify-between gap-4">
            <span>
              <span className="block text-sm font-medium">Deals by email</span>
              <span className="text-xs text-muted-foreground">Member deals and your birthday treat. Off any time.</span>
            </span>
            <Switch checked={form.marketing} onCheckedChange={(v) => setForm({ ...form, marketing: v })} aria-label="Deals by email" />
          </label>
          {msg && (
            <p role={msg.ok ? "status" : "alert"} className={cn("text-sm", msg.ok ? "text-success" : "text-destructive")}>
              {msg.text}
            </p>
          )}
          <button type="submit" disabled={!!busy} className={inkButton}>
            {busy === "save" ? <Busy>Saving…</Busy> : "Save"}
          </button>
          <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-foreground/10 pt-5 text-sm">
            <button type="button" disabled={!!busy} onClick={() => leave("out")} className="underline underline-offset-4 disabled:opacity-60">
              {busy === "out" ? <Busy>Signing out…</Busy> : "Sign out"}
            </button>
            <button type="button" disabled={!!busy} onClick={() => setLeaving(true)} className="text-muted-foreground underline underline-offset-4 hover:text-destructive disabled:opacity-60">
              Leave the club
            </button>
          </div>
        </form>
      </aside>

      <AlertDialog open={leaving} onOpenChange={setLeaving}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogTitle>Leave the club?</AlertDialogTitle>
          <AlertDialogDescription>
            Your unused rewards are deleted and you stop getting member deals. Your past orders stay with the restaurant.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Stay</AlertDialogCancel>
            <AlertDialogAction className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => leave("leave")}>
              {busy === "leave" ? <Busy>Leaving…</Busy> : "Leave the club"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
