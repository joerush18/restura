/** Cancelling refunds only what Stripe took: a paid online order with its payment id. */
export function refundDecision(o: { paymentStatus: string; paymentMethod: string | null; stripePaymentIntentId: string | null }): "refund" | "none" {
  return o.paymentStatus === "PAID" && o.paymentMethod === "ONLINE" && o.stripePaymentIntentId ? "refund" : "none";
}
