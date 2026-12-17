import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@restura/lib/stripe";
import { handleEvent } from "@restura/services/payment.service";
import { logError } from "@restura/lib/utils/error-handler";

export const dynamic = "force-dynamic";

/** Stripe Connect webhook: events from restaurants' accounts (payments, refunds, account updates). */
export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const sig = req.headers.get("stripe-signature");
  if (!secret || !sig) return NextResponse.json({ error: "Not configured" }, { status: 400 });
  let event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), sig, secret);
  } catch {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }
  try {
    await handleEvent(event);
  } catch (e) {
    logError(e, `Stripe webhook ${event.type}`);
    return NextResponse.json({ error: "Failed" }, { status: 500 }); // Stripe retries
  }
  return NextResponse.json({ received: true });
}
