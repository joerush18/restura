/** A problem with what the customer sent: safe to show them (API returns 400). */
export class OrderInputError extends Error {}

const cents = (n: number) => Math.round(n * 100) / 100;

/** Flat delivery fee, read by both checkout and the server. */
export const DELIVERY_FEE = 10;

/**
 * Price an order from the restaurant's own menu rows. The client's prices are ignored,
 * dishes must belong to the restaurant (menus is already scoped) and be available.
 */
export function priceItems(
  // extra = option add-ons per unit, worked out on the server (priceChoices), never by the client
  items: { menuId: string; quantity: number; extra?: number }[],
  menus: { id: string; title: string; price: string; isAvailable: boolean }[]
) {
  const byId = new Map(menus.map((m) => [m.id, m]));
  const lines = items.map(({ menuId, quantity, extra = 0 }) => {
    const menu = byId.get(menuId);
    if (!menu) throw new OrderInputError("One of the dishes is no longer on the menu.");
    if (!menu.isAvailable) throw new OrderInputError(`${menu.title} is sold out. Please remove it from your order.`);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw new OrderInputError("Invalid quantity.");
    const price = cents(Number(menu.price) + extra);
    if (!Number.isFinite(price) || price < 0) throw new OrderInputError(`${menu.title} can't be ordered right now.`);
    return { menuId, quantity, price, total: cents(price * quantity) };
  });
  return { lines, subtotal: cents(lines.reduce((s, l) => s + l.total, 0)) };
}

/** Which table a new order belongs to. `tables` = the restaurant's active tables. */
export function resolveTable(orderType: string, tableId: string | undefined | null, tables: { id: string }[]) {
  if (orderType !== "DINE_IN") return null;
  if (!tableId) return null; // optional: without one, staff seat the guest
  if (!tables.some((t) => t.id === tableId)) throw new OrderInputError("That table isn't available. Please choose another.");
  return tableId;
}
