/**
 * Combos: a set meal at a fixed price, made of slots ("1 main", "2 drinks"). Staff fill each slot
 * with a dish in Waiter; the dishes go to the kitchen as normal lines, sharing the combo price.
 */

export type ComboSlot = { id: string; name: string; qty: number; menuIds: string[]; categoryIds: string[] };
export type ComboInput = { name: string; price: number; slots: Omit<ComboSlot, "id">[] | ComboSlot[] };
export type ComboPick = { slotId: string; menuId: string };

const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

export function parseSlots(json: unknown): ComboSlot[] {
  if (!Array.isArray(json)) return [];
  return json.flatMap((s) =>
    s && typeof s.id === "string" && typeof s.name === "string" && Number.isInteger(s.qty) && s.qty > 0
      ? [{ id: s.id, name: s.name, qty: s.qty, menuIds: strings(s.menuIds), categoryIds: strings(s.categoryIds) }]
      : []
  );
}

/** A slot with no dishes or categories picked takes any dish. */
export function slotAllows(slot: ComboSlot, dish: { id: string; categoryIds: string[] }) {
  if (!slot.menuIds.length && !slot.categoryIds.length) return true;
  return slot.menuIds.includes(dish.id) || dish.categoryIds.some((c) => slot.categoryIds.includes(c));
}

/** null when the picks fill every slot exactly with allowed dishes; otherwise what to tell staff. */
export function checkPicks(slots: ComboSlot[], picks: ComboPick[], dishes: { id: string; categoryIds: string[] }[]): string | null {
  if (picks.some((p) => !slots.some((s) => s.id === p.slotId))) return "That combo has changed. Please choose again.";
  for (const s of slots) {
    const mine = picks.filter((p) => p.slotId === s.id);
    for (const p of mine) {
      const dish = dishes.find((d) => d.id === p.menuId);
      if (!dish || !slotAllows(s, dish)) return `That dish can't go in ${s.name}.`;
    }
    if (mine.length !== s.qty) return `Choose ${s.qty} for ${s.name}.`;
  }
  return null;
}

/** Shares the combo price across its dishes in proportion to their menu prices; the cents add up exactly. */
export function splitPrice(price: number, bases: number[]): number[] {
  const total = Math.round(price * 100);
  const sum = bases.reduce((s, b) => s + Math.max(0, b), 0);
  const parts = bases.map((b) => Math.floor(sum > 0 ? (total * Math.max(0, b)) / sum : total / bases.length));
  let left = total - parts.reduce((s, p) => s + p, 0);
  for (let i = 0; left > 0; i = (i + 1) % parts.length, left--) parts[i] += 1;
  return parts.map((p) => p / 100);
}

const newId = () => Math.random().toString(36).slice(2, 10);

export function cleanCombo(input: ComboInput): { ok: true; value: { name: string; price: number; slots: ComboSlot[] } } | { ok: false; error: string } {
  const name = String(input?.name ?? "").trim().slice(0, 60);
  if (!name) return { ok: false, error: "Give the combo a name." };
  const price = Math.round(Number(input?.price) * 100) / 100;
  if (!(price > 0) || price > 10000) return { ok: false, error: "Set a price above $0." };
  const raw = Array.isArray(input?.slots) ? input.slots.slice(0, 8) : [];
  if (!raw.length) return { ok: false, error: "Add at least one slot, such as “1 main”." };
  const slots: ComboSlot[] = [];
  for (const s of raw) {
    const sName = String(s?.name ?? "").trim().slice(0, 40);
    if (!sName) return { ok: false, error: "Name every slot, such as “Main”." };
    const qty = Math.min(5, Math.max(1, Math.round(Number(s?.qty) || 1)));
    const id = "id" in s && typeof s.id === "string" && s.id ? s.id : newId();
    slots.push({ id, name: sName, qty, menuIds: strings(s?.menuIds), categoryIds: strings(s?.categoryIds) });
  }
  return { ok: true, value: { name, price, slots } };
}
