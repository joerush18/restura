/**
 * Online payments master switch. Off unless NEXT_PUBLIC_PAYMENTS_ENABLED=true: orders are then
 * placed unpaid (paid at the counter or on pickup) and the Stripe screens are hidden.
 */
export const paymentsEnabled = () => process.env.NEXT_PUBLIC_PAYMENTS_ENABLED === "true";
