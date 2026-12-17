"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, ExternalLink, Wallet } from "lucide-react";
import { Button } from "@restura/components/ui/button";
import Busy from "@restura/components/custom/Busy";
import { showErrorToast, showSuccessToast } from "@restura/lib/utils/toast-utils";
import { disconnectStripe, startConnect } from "@restura/actions/payments/action";
import type { PaymentSettings as Settings } from "@restura/services/payment.service";

/** Connect, finish or manage the restaurant's own Stripe account. */
export default function PaymentSettings({ businessId, initial }: { businessId: string; initial: Settings }) {
  const [s, setS] = useState(initial);
  const [busy, setBusy] = useState<"connect" | "disconnect" | null>(null);

  const connect = async () => {
    setBusy("connect");
    const r = await startConnect(businessId);
    if (r.url) window.location.href = r.url;
    else {
      showErrorToast("Couldn't open Stripe", r.error);
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!window.confirm("Disconnect Stripe? Guests won't be able to order pickup or delivery until you connect again. Your Stripe account and its money stay yours.")) return;
    setBusy("disconnect");
    const r = await disconnectStripe(businessId);
    setBusy(null);
    if (r.ok) {
      setS({ ...s, state: "none", accountName: null });
      showSuccessToast("Stripe disconnected");
    }
  };

  if (!s.configured) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
        Payments aren&apos;t switched on for Restura yet. Online ordering opens once they are.
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-6">
      {s.state === "none" && (
        <>
          <div className="flex items-start gap-3">
            <Wallet className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
            <div>
              <p className="font-semibold">Connect Stripe to take online orders</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Pickup and delivery orders are paid upfront by card, Apple Pay, Google Pay or whatever you switch on in Stripe. Money goes straight to your bank.
                Setup takes about 5 minutes.
              </p>
            </div>
          </div>
          <Button className="rounded-full" onClick={connect} disabled={!!busy}>
            {busy === "connect" ? <Busy>Opening Stripe…</Busy> : "Connect Stripe"}
          </Button>
        </>
      )}
      {s.state === "unfinished" && (
        <>
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden />
            <div>
              <p className="font-semibold">Stripe needs a few more details</p>
              <p className="mt-1 text-sm text-muted-foreground">Finish setting up your account (bank details and ID) so guests can pay online.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button className="rounded-full" onClick={connect} disabled={!!busy}>
              {busy === "connect" ? <Busy>Opening Stripe…</Busy> : "Finish setup"}
            </Button>
            <Button variant="ghost" className="rounded-full" onClick={remove} disabled={!!busy}>
              {busy === "disconnect" ? <Busy>Disconnecting…</Busy> : "Disconnect"}
            </Button>
          </div>
        </>
      )}
      {s.state === "ready" && (
        <>
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
            <div>
              <p className="font-semibold">Taking payments{s.accountName ? ` as ${s.accountName}` : ""}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Payouts, refunds and payment methods (Apple Pay, Afterpay, Zip…) are managed in your Stripe dashboard.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="outline" className="rounded-full">
              <a href="https://dashboard.stripe.com" target="_blank" rel="noreferrer">
                Open Stripe <ExternalLink className="ml-2 h-4 w-4" aria-hidden />
              </a>
            </Button>
            <Button variant="ghost" className="rounded-full" onClick={remove} disabled={!!busy}>
              {busy === "disconnect" ? <Busy>Disconnecting…</Busy> : "Disconnect"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
