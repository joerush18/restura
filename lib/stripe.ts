import Stripe from "stripe";

let client: Stripe | null = null;

/** True when Restura's own Stripe (Connect platform) key is set. */
export const paymentsConfigured = () => !!process.env.STRIPE_SECRET_KEY;

/** The platform's Stripe client. Calls for a restaurant pass { stripeAccount } per request. */
export function stripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Payments aren't set up");
  return (client ??= new Stripe(key));
}
