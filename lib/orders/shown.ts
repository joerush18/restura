/**
 * Orders placed online but not paid yet (AWAITING_PAYMENT) are invisible until Stripe confirms.
 * Spread one of these into every order lookup's where: SHOWN hides them, COUNTED also skips
 * cancelled orders. lib/orders/shown.test.mts checks that no lookup forgets.
 */
export const SHOWN = { status: { not: "AWAITING_PAYMENT" as const } };
export const COUNTED = { status: { notIn: ["AWAITING_PAYMENT" as const, "CANCELLED" as const] } };
