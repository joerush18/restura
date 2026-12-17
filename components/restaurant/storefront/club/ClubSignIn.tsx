"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import Busy from "@restura/components/custom/Busy";
import { fieldLabel, inkButton, underlineField } from "../styles";
import { clubApi } from "./api";

/** Join or sign in: email, then the 6-digit code from the email. No password. */
export default function ClubSignIn({ businessId }: { businessId: string }) {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const send = (e?: React.FormEvent) => {
    e?.preventDefault();
    run(async () => {
      await clubApi("code", "POST", { businessId, email });
      setStep("code");
      setCode("");
      setNote(`We sent a code to ${email.trim()}. It works for 10 minutes.`);
    });
  };

  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      await clubApi("verify", "POST", { businessId, email, code });
      router.refresh();
    });
  };

  return (
    <div className="rounded-[2rem] border border-foreground/10 bg-card p-8 sm:p-10">
      {step === "email" ? (
        <form onSubmit={send} className="space-y-8" noValidate>
          <div>
            <h2 className="font-display text-3xl">Join, or sign in</h2>
            <p className="mt-2 text-muted-foreground">Just your email. We&apos;ll send you a 6-digit code: no password to remember.</p>
          </div>
          <label className="block">
            <span className={fieldLabel}>Email</span>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={underlineField}
              aria-invalid={!!error}
              aria-describedby={error ? "club-error" : undefined}
            />
          </label>
          {error && (
            <p id="club-error" role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy || !email.trim()} className={inkButton}>
            {busy ? <Busy>Sending…</Busy> : <>Email me a code <ArrowRight className="h-4 w-4" aria-hidden /></>}
          </button>
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-8" noValidate>
          <div>
            <h2 className="font-display text-3xl">Check your email</h2>
            <p className="mt-2 text-muted-foreground" aria-live="polite">{note}</p>
          </div>
          <label className="block">
            <span className={fieldLabel}>6-digit code</span>
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className={`${underlineField} font-mono text-3xl tracking-[0.5em]`}
              aria-invalid={!!error}
              aria-describedby={error ? "club-error" : undefined}
            />
          </label>
          {error && (
            <p id="club-error" role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" disabled={busy || code.length !== 6} className={inkButton}>
              {busy ? <Busy>Checking…</Busy> : "Sign in"}
            </button>
            <button type="button" disabled={busy} onClick={() => send()} className="text-sm underline underline-offset-4 disabled:opacity-60">
              Send a new code
            </button>
            <button type="button" disabled={busy} onClick={() => { setStep("email"); setError(null); }} className="text-sm text-muted-foreground underline underline-offset-4">
              Use another email
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
