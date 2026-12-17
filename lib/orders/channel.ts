/** Where an order came from, for the Orders list tabs. Online = placed on the website (pickup or delivery). */

export type Channel = "online" | "dine-in" | "all";

export const isOnline = (o: { orderType: string }) => o.orderType === "TAKEAWAY" || o.orderType === "DELIVERY";

export function byChannel<T extends { orderType: string }>(orders: T[], channel: Channel): T[] {
  if (channel === "all") return orders;
  return orders.filter((o) => isOnline(o) === (channel === "online"));
}

/** Still to be dealt with: the count on the Online tab. */
export const needsAction = (o: { status: string }) => o.status !== "DELIVERED" && o.status !== "CANCELLED";
