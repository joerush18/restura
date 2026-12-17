/**
 * Wording for the floor plan's Activity log. A line is saved as a short headline ("Order accepted");
 * the table, order number, items and amount are shown beside it (present), not written into it.
 */

export type ActivityKind = "order" | "table" | "payment";
export type OrderSource = "qr" | "waiter" | "web";

const SOURCE: Record<OrderSource, string> = { qr: "QR code", waiter: "Waiter", web: "website" };
const STATUS: Record<string, string> = { CONFIRMED: "Order accepted", PREPARING: "Cooking started", READY: "Ready to serve", DELIVERED: "Served", CANCELLED: "Cancelled" };

export function whereText(o: { orderType: string; tableName: string | null }) {
  if (o.tableName) return o.tableName;
  return o.orderType === "DELIVERY" ? "Delivery" : o.orderType === "TAKEAWAY" ? "Pickup" : "Dine-in";
}

export const newOrderText = (source: OrderSource) => `New order via ${SOURCE[source]}`;

/** null for a status that isn't worth a line (e.g. back to pending). auto = changed by the automatic rules. */
export function statusText(status: string, auto = false) {
  const t = STATUS[status];
  return t ? (auto ? `${t} automatically` : t) : null;
}

export function itemsLine(items: { quantity: number; title: string }[], max = 200) {
  const parts = items.map((i) => `${i.quantity}× ${i.title}`);
  let out = "";
  for (let k = 0; k < parts.length; k++) {
    const rest = parts.length - k - 1;
    const next = out ? `${out}, ${parts[k]}` : parts[k];
    // keep room for ", +N more" when something is left over
    if (next.length > max - (rest ? 10 : 0)) return `${out}, +${parts.length - k} more`;
    out = next;
  }
  return out;
}

export type Presented = { title: string; note: string | null; place: string | null; ref: string | null; amount: number | null; items: string[]; moreItems: number; problem: boolean; who: string | null };

const PROBLEM = /cancelled|without paying|refunded/i;
const SHOW_ITEMS = 3;

/** How one saved line is shown: headline, then table / number / items / amount as their own pieces. */
export function present(
  r: { kind: string; text: string; detail: string | null; tableName: string | null; actorName?: string | null },
  order: { code: string; orderType: string; total: number } | null,
): Presented {
  let title = r.text;
  let note: string | null = null;
  let amount: number | null = null;
  let items: string[] = [];
  let moreItems = 0;

  const via = title.match(/^(New order) (via .+)$/);
  if (via) [title, note] = [via[1], via[2]];
  // A bill's amount is written last ("Bill paid · card · $62.40") because no order holds it.
  const money = title.match(/^(.*?) · \$(\d+(?:\.\d+)?)$/);
  if (money) [title, amount] = [money[1], Number(money[2])];

  if (via && r.detail) {
    const all = r.detail.split(", ");
    const extra = all[all.length - 1].match(/^\+(\d+) more$/);
    const listed = extra ? all.slice(0, -1) : all;
    items = listed.slice(0, SHOW_ITEMS);
    moreItems = listed.length - items.length + (extra ? Number(extra[1]) : 0);
  } else if (r.detail) note = r.detail;

  // Orders show their total when they arrive or are paid; a status change is about the cooking, not money.
  if (amount == null && order && (via || r.kind === "payment")) amount = order.total;

  return {
    title,
    note,
    place: r.tableName ?? (order ? whereText({ orderType: order.orderType, tableName: null }) : null),
    ref: order ? `#${order.code}` : null,
    amount,
    items,
    moreItems,
    problem: PROBLEM.test(r.text) || PROBLEM.test(r.detail ?? ""),
    who: r.actorName ?? null,
  };
}
