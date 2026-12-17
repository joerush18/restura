import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs";
import { UtensilsCrossed } from "lucide-react";
import { joinTeam } from "@restura/actions/team/action";
import SwitchAccount from "@restura/app/join/[token]/SwitchAccount";

export const metadata: Metadata = { title: "Join the team · Restura" };

// Signed-out people are sent to sign in by the middleware first, then come back here.
export default async function JoinPage({ params }: { params: { token: string } }) {
  if (!auth().userId) redirect(`/sign-in?redirect_url=${encodeURIComponent(`/join/${params.token}`)}`);
  const r = await joinTeam(params.token);
  if (r.ok) redirect(`/${r.businessId}${r.path && r.path !== "none" ? `/${r.path}` : ""}`);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-md space-y-5 rounded-2xl border border-border bg-card p-8 text-center shadow-soft">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <UtensilsCrossed className="h-5 w-5" aria-hidden />
        </span>
        <div className="space-y-2">
          <h1 className="text-xl font-semibold">We couldn&apos;t add you to the team</h1>
          <p role="alert" className="text-sm text-muted-foreground">{r.message}</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <SwitchAccount back={`/join/${params.token}`} />
          <Link href="/" className="inline-flex h-11 items-center justify-center rounded-full border border-border px-5 text-sm font-medium hover:bg-muted">
            Go to Restura
          </Link>
        </div>
      </div>
    </main>
  );
}
