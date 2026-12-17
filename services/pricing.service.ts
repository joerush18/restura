import prismadb from "@restura/lib/prismadb";
import { priceItems, OrderInputError } from "@restura/lib/orders/price";
import { OptionError, parseGroups, priceChoices, type Selection } from "@restura/lib/menu/options";
import type { QuoteLine } from "@restura/lib/deals/rules";
import { checkPicks, parseSlots, splitPrice } from "@restura/lib/deals/combo";

/** combo: this dish fills slotId of combo id; key groups the dishes of one combo on the order. */
export type ComboRef = { id: string; key: string; slotId: string };
export type BasketItem = { menuId: string; quantity: number; price?: number; options?: Selection; note?: string; combo?: ComboRef };
const cents = (n: number) => Math.round(n * 100) / 100;

/**
 * Price a basket from the restaurant's own menu rows, options included. Used by order
 * creation and the deals quote so both always agree. Nothing price-related comes from the client.
 */
export async function priceOrderItems(businessId: string, items: BasketItem[]) {
  const menus = await prismadb.menu.findMany({
    where: { businessId, id: { in: items.map((i) => i.menuId) } },
    select: { id: true, title: true, price: true, isAvailable: true, options: true, categories: { select: { id: true } } },
  });
  const choices = items.map((i) => {
    const menu = menus.find((m) => m.id === i.menuId);
    try {
      return priceChoices(parseGroups(menu?.options), i.options && typeof i.options === "object" ? i.options : {});
    } catch (e) {
      if (e instanceof OptionError) throw new OrderInputError(`${menu?.title ?? "A dish"}: ${e.message}`);
      throw e;
    }
  });
  const priced = priceItems(
    items.map((i, k) => ({ menuId: i.menuId, quantity: i.quantity, extra: choices[k].extra })),
    menus
  );
  // Combos: each one's dishes share its fixed price (option add-ons still on top). Combo lines take no other deal.
  const combo = await priceCombos(businessId, items, priced.lines, menus, choices.map((c) => c.extra));
  const lines = priced.lines.map((l, k) => (combo.prices[k] != null ? { ...l, price: combo.prices[k]!, total: cents(combo.prices[k]! * l.quantity) } : l));
  const subtotal = cents(lines.reduce((s, l) => s + l.total, 0));
  const plain = lines.filter((_, k) => combo.prices[k] == null);
  const quoteLines: QuoteLine[] = plain.map((l) => ({
    menuId: l.menuId,
    unitPrice: l.price,
    quantity: l.quantity,
    categoryIds: menus.find((m) => m.id === l.menuId)?.categories.map((c) => c.id) ?? [],
  }));
  const names = Object.fromEntries(menus.map((m) => [m.id, m.title]));
  // dealSubtotal: what whole-order deals work on (everything but combos).
  const dealSubtotal = cents(plain.reduce((s, l) => s + l.total, 0));
  return { lines, subtotal, dealSubtotal, choices, quoteLines, names, combos: combo.refs };
}

async function priceCombos(
  businessId: string,
  items: BasketItem[],
  lines: { price: number; quantity: number }[],
  menus: { id: string; title: string; categories: { id: string }[] }[],
  extras: number[]
): Promise<{ prices: (number | null)[]; refs: ({ id: string; name: string; key: string } | null)[] }> {
  const prices: (number | null)[] = items.map(() => null);
  const refs: ({ id: string; name: string; key: string } | null)[] = items.map(() => null);
  const keyed = items.map((i, k) => ({ i, k })).filter((x) => x.i.combo && typeof x.i.combo.key === "string" && typeof x.i.combo.id === "string");
  if (!keyed.length) return { prices, refs };
  const combos = await prismadb.combo.findMany({ where: { businessId, isActive: true, id: { in: keyed.map((x) => x.i.combo!.id) } } });
  const dishes = menus.map((m) => ({ id: m.id, categoryIds: m.categories.map((c) => c.id) }));
  for (const key of Array.from(new Set(keyed.map((x) => x.i.combo!.key)))) {
    const group = keyed.filter((x) => x.i.combo!.key === key);
    const c = combos.find((x) => x.id === group[0].i.combo!.id);
    if (!c || group.some((x) => x.i.combo!.id !== c.id)) throw new OrderInputError("That combo isn't available now.");
    if (group.some((x) => x.i.quantity !== 1)) throw new OrderInputError("Add a combo's dishes one at a time.");
    const err = checkPicks(parseSlots(c.slots), group.map((x) => ({ slotId: x.i.combo!.slotId, menuId: x.i.menuId })), dishes);
    if (err) throw new OrderInputError(`${c.name}: ${err}`);
    const split = splitPrice(c.price, group.map((x) => lines[x.k].price - extras[x.k]));
    group.forEach((x, n) => {
      prices[x.k] = cents(split[n] + extras[x.k]);
      refs[x.k] = { id: c.id, name: c.name, key };
    });
  }
  return { prices, refs };
}

export type PricedBasket = Awaited<ReturnType<typeof priceOrderItems>>;
