// Pure kitchen rules (no imports: tested with node --test).

export type KitchenStatus = "PENDING" | "CONFIRMED" | "PREPARING" | "READY" | "DELIVERED" | "CANCELLED";

const DEFAULT_PREP_MIN = 15;
const VERY_LATE_AFTER_MIN = 10;

/** How the ticket is doing against its longest dish's prep time. */
export function urgency(createdAt: Date, prepMinutes: number[], now: Date): "on-time" | "late" | "very-late" {
  const budget = prepMinutes.length ? Math.max(...prepMinutes) : DEFAULT_PREP_MIN;
  const elapsed = (now.getTime() - createdAt.getTime()) / 60_000;
  if (elapsed >= budget + VERY_LATE_AFTER_MIN) return "very-late";
  if (elapsed > budget) return "late";
  return "on-time";
}

/** The one-tap next step on a ticket: Accept → Start cooking → Ready → Done. */
export function nextStatus(status: string): KitchenStatus | null {
  switch (status) {
    case "PENDING":
      return "CONFIRMED";
    case "CONFIRMED":
      return "PREPARING";
    case "PREPARING":
      return "READY";
    case "READY":
      return "DELIVERED";
    default:
      return null;
  }
}

/** Orders nobody accepts in this time are cancelled. */
export const ACCEPT_WITHIN_MIN = 10;
/** Dine-in and pickup orders left "Ready" this long are marked done. */
export const FINISH_READY_AFTER_MIN = 15;

export function autoCutoffs(now: Date) {
  return {
    cancelPendingBefore: new Date(now.getTime() - ACCEPT_WITHIN_MIN * 60_000),
    finishReadyBefore: new Date(now.getTime() - FINISH_READY_AFTER_MIN * 60_000),
  };
}

/** The short code a customer copies, from a full order number, "#code" or a tracking link. */
export function orderCode(input: string): string | null {
  const last = input.trim().split(/[-=#/\s]/).filter(Boolean).pop() ?? "";
  const code = last.replace(/[^a-z0-9]/gi, "").toUpperCase();
  return code.length >= 6 ? code : null;
}

/** Position on the tracker: Received, Accepted, Cooking, Ready, Done (-1 = cancelled). */
export function trackStep(status: string): number {
  return ["PENDING", "CONFIRMED", "PREPARING", "READY", "DELIVERED"].indexOf(status);
}
