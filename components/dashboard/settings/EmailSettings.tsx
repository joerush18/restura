"use client";

import { useState } from "react";
import { AlertTriangle, Eye, Mail, Send } from "lucide-react";
import { Switch } from "@restura/components/ui/switch";
import { Button } from "@restura/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@restura/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@restura/components/ui/tooltip";
import Busy from "@restura/components/custom/Busy";
import { cn } from "@restura/lib/utils";
import { showErrorToast, showSuccessToast } from "@restura/lib/utils/toast-utils";
import { EMAIL_KINDS } from "@restura/lib/email/rules";
import { PRO_EMAIL_KINDS } from "@restura/lib/plans/features";
import { usePlan } from "@restura/components/dashboard/plan/PlanProvider";
import {
  getEmailSettings,
  previewEmail,
  sendTestEmail,
  setEmailEnabled,
  type EmailLogView,
} from "@restura/actions/email/action";

const label = (kind: string) =>
  kind.startsWith("test:") ? "Test email" : EMAIL_KINDS.find((k) => k.id === kind)?.label ?? kind;

const STATUS = {
  SENT: { text: "Sent", cls: "bg-success/10 text-success" },
  FAILED: { text: "Failed", cls: "bg-destructive/10 text-destructive" },
  SKIPPED: { text: "Skipped", cls: "bg-muted text-muted-foreground" },
} as Record<string, { text: string; cls: string }>;

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

type Props = { businessId: string; initial: { off: string[]; ready: boolean; recent: EmailLogView[] } };

/** Settings → Emails: a switch per email, preview, send-to-me test, and the recent log. */
export default function EmailSettings({ businessId, initial }: Props) {
  const [off, setOff] = useState(new Set(initial.off));
  const [recent, setRecent] = useState(initial.recent);
  const [busy, setBusy] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ subject: string; html: string } | null>(null);
  const proEmails = usePlan().can("proEmails");

  const toggle = async (kind: string, on: boolean) => {
    setOff((s) => {
      const n = new Set(s);
      if (on) n.delete(kind);
      else n.add(kind);
      return n;
    });
    try {
      await setEmailEnabled(businessId, kind, on);
    } catch {
      setOff((s) => {
        const n = new Set(s);
        if (on) n.add(kind);
        else n.delete(kind);
        return n;
      });
      showErrorToast("Couldn't save", "That email wasn't changed. Please try again.");
    }
  };

  const open = async (kind: string) => {
    setBusy(`preview:${kind}`);
    try {
      setPreview(await previewEmail(businessId, kind));
    } catch {
      showErrorToast("Couldn't load the preview", "Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const test = async (kind: string) => {
    setBusy(`test:${kind}`);
    try {
      const res = await sendTestEmail(businessId, kind);
      if (res.ok) showSuccessToast("Test sent", "Check your inbox in a minute.");
      else showErrorToast("Test not sent", res.error ?? "Please try again.");
      setRecent((await getEmailSettings(businessId)).recent);
    } catch {
      showErrorToast("Test not sent", "Please try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      {!initial.ready && (
        <p className="flex items-start gap-2 rounded-2xl bg-warning/10 p-4 text-sm text-warning">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          Emails aren&apos;t set up yet — they&apos;re being logged below but not sent.
        </p>
      )}

      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        {EMAIL_KINDS.map(({ id, label: name, hint }) => {
          const proOnly = PRO_EMAIL_KINDS.includes(id) && !proEmails;
          const on = !off.has(id) && !proOnly;
          const labelId = `email-${id}`;
          return (
            <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
              <Switch checked={on} disabled={proOnly} onCheckedChange={(v) => toggle(id, v)} aria-labelledby={labelId} />
              <div className="min-w-0 flex-1 basis-48">
                <p id={labelId} className={cn("font-semibold", !on && "text-muted-foreground")}>
                  {name}
                  {proOnly && (
                    <span className="ml-2 rounded-md bg-highlight/10 px-1.5 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wide text-highlight">
                      Pro
                    </span>
                  )}
                </p>
                <p className="text-sm text-muted-foreground">{hint}</p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-10 rounded-full"
                  disabled={busy !== null}
                  onClick={() => open(id)}
                >
                  {busy === `preview:${id}` ? <Busy>Opening…</Busy> : <><Eye className="mr-2 h-4 w-4" aria-hidden />Preview</>}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-10 rounded-full"
                  disabled={busy !== null || !initial.ready || proOnly}
                  onClick={() => test(id)}
                  title={initial.ready ? "Sends a sample to your restaurant email" : "Set up email first"}
                >
                  {busy === `test:${id}` ? <Busy>Sending…</Busy> : <><Send className="mr-2 h-4 w-4" aria-hidden />Send me a test</>}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <section aria-labelledby="recent-emails" className="space-y-3">
        <h3 id="recent-emails" className="font-semibold">
          Recent emails
        </h3>
        {recent.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            <Mail className="h-6 w-6" aria-hidden />
            Nothing sent yet. Emails appear here as orders and bookings come in.
          </div>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {recent.map((r) => {
              const s = STATUS[r.status] ?? STATUS.SKIPPED;
              const chip = <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", s.cls)}>{s.text}</span>;
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm">
                  <span className="min-w-0 flex-1 basis-40 font-medium">{label(r.kind)}</span>
                  <span className="min-w-0 basis-48 truncate text-muted-foreground">{r.to}</span>
                  <span className="w-32 text-muted-foreground tabular-nums">{when(r.createdAt)}</span>
                  {r.error && r.status !== "SENT" ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button type="button" className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                          {chip}
                          <span className="sr-only">: {r.error}</span>
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>{r.error}</TooltipContent>
                    </Tooltip>
                  ) : (
                    chip
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-w-2xl gap-0 overflow-hidden p-0 sm:rounded-2xl">
          <DialogTitle className="border-b border-border px-5 py-4 pr-12 text-base">
            <span className="block text-xs font-medium text-muted-foreground">Subject</span>
            {preview?.subject}
          </DialogTitle>
          {preview && (
            <iframe title="Email preview" sandbox="" srcDoc={preview.html} className="h-[min(70vh,640px)] w-full bg-[#f4f4f5]" />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
