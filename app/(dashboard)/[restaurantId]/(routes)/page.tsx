import React from "react";
import Link from "next/link";
import { ArrowRight, Wallet } from "lucide-react";
import Home from "@restura/components/dashboard/home/Home";
import prismadb from "@restura/lib/prismadb";
import { paymentsEnabled } from "@restura/lib/payments/enabled";
import { redirect } from "next/navigation";
import { requireAccess } from "@restura/lib/auth/access";
import { firstAllowedPath } from "@restura/lib/team/permissions";

const DashboardPage = async ({ params }: { params: { restaurantId: string } }) => {
  const me = await requireAccess(params.restaurantId);
  // The home page shows revenue: staff without analytics open their own page instead.
  const home = firstAllowedPath(me.permissions);
  if (home === "none")
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-border p-8 text-center">
        <p className="text-lg font-semibold">No access yet</p>
        <p className="mt-2 text-sm text-muted-foreground">Your role doesn&apos;t include any pages. Ask the owner or a manager to change it.</p>
      </div>
    );
  if (home) redirect(`/${params.restaurantId}/${home}`);
  const b = await prismadb.business.findUnique({ where: { id: params.restaurantId }, select: { stripeReady: true } });
  return (
    <div className="space-y-6">
      {paymentsEnabled() && b && !b.stripeReady && (
        <Link
          href={`/${params.restaurantId}/settings/payments`}
          className="flex items-center gap-4 rounded-2xl border border-primary/30 bg-primary/5 p-5 transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Wallet className="h-6 w-6 shrink-0 text-primary" aria-hidden />
          <span className="flex-1">
            <span className="block font-semibold">Connect Stripe to take orders</span>
            <span className="block text-sm text-muted-foreground">Pickup and delivery are paid online. Until Stripe is set up, your website can&apos;t take orders.</span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0" aria-hidden />
        </Link>
      )}
      <Home />
    </div>
  );
};

export default DashboardPage;
