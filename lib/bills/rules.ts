/** Rounds that belong on a bill: not cancelled, and not an online order still waiting to be paid. */
export function billRounds<T extends { status: string }>(rounds: T[]): T[] {
  return rounds.filter((r) => r.status !== "CANCELLED" && r.status !== "AWAITING_PAYMENT");
}

/** What the table owes: every round that counts, to the cent. */
export function billTotal(rounds: { total: number; status: string }[]): number {
  return Math.round(billRounds(rounds).reduce((sum, r) => sum + r.total, 0) * 100) / 100;
}

/** "T4", or "Walk-in · Sam" for a party without a table. */
export function billLabel(b: { tableName: string | null; name: string | null }): string {
  if (b.tableName) return b.tableName;
  return b.name ? `Walk-in · ${b.name}` : "Walk-in";
}

/** Orders on the bill not served yet: the bill can't be generated or paid until there are none. */
export function unserved<T extends { status: string }>(rounds: T[]): T[] {
  return billRounds(rounds).filter((r) => r.status !== "DELIVERED");
}

/** The bill's dishes for the receipt: the same dish with the same choices adds up across orders. */
export function receiptLines(rounds: { status: string; items: { title: string; quantity: number; total: number; detail: string; combo: string | null }[] }[]) {
  const lines = new Map<string, { title: string; detail: string | null; quantity: number; total: number }>();
  for (const r of billRounds(rounds))
    for (const i of r.items) {
      const detail = [i.combo, i.detail].filter(Boolean).join(" · ") || null;
      const k = `${i.title}|${detail ?? ""}`;
      const l = lines.get(k);
      if (l) {
        l.quantity += i.quantity;
        l.total = Math.round((l.total + i.total) * 100) / 100;
      } else lines.set(k, { title: i.title, detail, quantity: i.quantity, total: i.total });
    }
  return Array.from(lines.values());
}
