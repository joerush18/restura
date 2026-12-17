export type AccountState = "none" | "unfinished" | "ready";

/**
 * Where a restaurant's Stripe setup is. Ready means Stripe has switched on card payments for it
 * (Accounts v2: configuration.merchant.capabilities.card_payments.status === "active").
 */
export function accountState(a: { cardPayments: string | null | undefined } | null): AccountState {
  if (!a) return "none";
  return a.cardPayments === "active" ? "ready" : "unfinished";
}
