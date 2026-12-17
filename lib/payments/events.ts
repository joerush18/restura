/** What a Stripe event (from a restaurant's connected account) means for Restura. */
export type EventAction =
  | { kind: "paid"; orderId: string; sessionId: string; intentId: string | null; account: string }
  | { kind: "dropped"; orderId: string; sessionId: string; account: string }
  | { kind: "refunded"; intentId: string; account: string }
  | { kind: "account"; accountId: string }
  | { kind: "ignore" };

type StripeEvent = { type: string; account?: string | null; data: { object: any } };

const idOf = (v: unknown): string | null => (typeof v === "string" ? v : v && typeof v === "object" && "id" in v ? String((v as { id: unknown }).id) : null);

/**
 * Pure: the caller still checks that the order belongs to the restaurant whose account sent it.
 * "completed" with payment_status "unpaid" is a delayed method still going through: wait for async_*.
 */
export function eventAction(e: StripeEvent): EventAction {
  const o = e.data?.object ?? {};
  if (e.type === "account.updated") return typeof o.id === "string" ? { kind: "account", accountId: o.id } : { kind: "ignore" };
  // Accounts v2 restaurants announce readiness this way: card payments switched on or off.
  if (e.type === "capability.updated") return o.id === "card_payments" && typeof o.account === "string" ? { kind: "account", accountId: o.account } : { kind: "ignore" };
  const account = e.account;
  if (!account) return { kind: "ignore" };
  if (e.type === "charge.refunded") {
    const intentId = idOf(o.payment_intent);
    return intentId && o.amount_refunded >= o.amount ? { kind: "refunded", intentId, account } : { kind: "ignore" };
  }
  const orderId = o.metadata?.orderId;
  if (typeof orderId !== "string" || !orderId || typeof o.id !== "string") return { kind: "ignore" };
  const paid =
    (e.type === "checkout.session.completed" && o.payment_status === "paid") || e.type === "checkout.session.async_payment_succeeded";
  if (paid) return { kind: "paid", orderId, sessionId: o.id, intentId: idOf(o.payment_intent), account };
  if (e.type === "checkout.session.expired" || e.type === "checkout.session.async_payment_failed") return { kind: "dropped", orderId, sessionId: o.id, account };
  return { kind: "ignore" };
}

/** For an order still awaiting payment after its checkout should have ended: ask Stripe, then act. */
export function sweepAction(s: { status: string | null; payment_status: string } | null): "paid" | "drop" | "wait" {
  if (!s || s.status === "expired") return "drop";
  if (s.status === "complete" && (s.payment_status === "paid" || s.payment_status === "no_payment_required")) return "paid";
  return "wait";
}
