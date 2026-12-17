/** How an order gets paid. "free": a reward covered it all, nothing to charge. */
export type PayChoice = "online" | "counter" | "free";

const MIN_CHARGE = 0.5; // Stripe can't charge less than 50 cents

/**
 * Pickup and delivery are always paid online (so they need Stripe); table orders choose, and
 * fall back to the counter when the restaurant has no Stripe. An error comes back as a message.
 */
export function paymentPlan(i: { orderType: string; payAtCounter: boolean; total: number; stripeReady: boolean; paymentsOn: boolean; dineInAtEnd: boolean }): PayChoice | { error: string } {
  if (i.total <= 0) return "free";
  if (!i.paymentsOn) return "counter"; // payments switched off: every order is paid in person
  if (i.orderType === "DINE_IN" && i.dineInAtEnd) return "counter"; // the table settles its bill at the end
  if (i.orderType === "DINE_IN" && (i.payAtCounter || !i.stripeReady)) return "counter";
  if (!i.stripeReady) return { error: "We're not taking online orders right now." };
  if (i.total < MIN_CHARGE) return { error: "That total can't be paid online." };
  return "online";
}

/** Dollars to the whole cents Stripe wants. */
export const toCents = (total: number) => Math.round(total * 100);

export function paymentLabel(o: { paymentStatus: string; paymentMethod: string | null }): string {
  if (o.paymentStatus === "REFUNDED") return "Refunded";
  if (o.paymentStatus === "REFUND_FAILED") return "Refund failed: refund it in Stripe";
  if (o.paymentStatus !== "PAID") return "Unpaid";
  if (o.paymentMethod === "ONLINE") return "Paid online";
  if (o.paymentMethod === "CASH") return "Paid · cash";
  if (o.paymentMethod === "CARD") return "Paid · card";
  return "Nothing to pay";
}

/** Pickup and delivery need a ready Stripe account (unless payments are off); only an explicit "off" pauses ordering. */
export const takesOnlineOrders = (b: { stripeReady: boolean; acceptingOrders: boolean | null; paymentsOn: boolean }) =>
  (b.stripeReady || !b.paymentsOn) && b.acceptingOrders !== false;
